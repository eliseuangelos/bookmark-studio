import type {Project} from '../types/project';

export interface SavedProject { id: string; name: string; t: number; data: unknown }

const KEY_CURRENT = 'cur';
const PREFIX = 'prj:';

const db: Promise<IDBDatabase | null> = new Promise((resolve) => {
  try {
    const q = indexedDB.open('bookmark-studio', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('p');
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => resolve(null);
  } catch {
    resolve(null);
  }
});

async function request<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db;
  if (!d) throw new Error('IndexedDB indisponível');
  return new Promise<T>((ok, no) => {
    const q = f(d.transaction('p', mode).objectStore('p'));
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
}

export const newId = (): string => 'p' + Date.now().toString(36);

/** Autosave do projeto atual (silencioso se o IndexedDB não existir). */
export async function saveCurrent(p: Project): Promise<void> {
  if (!(await db)) return;
  await request('readwrite', (s) => s.put(JSON.stringify(p), KEY_CURRENT));
}

export async function loadCurrent(): Promise<unknown> {
  try {
    const v = await request<string | undefined>('readonly', (s) => s.get(KEY_CURRENT));
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export const putProject = (id: string, name: string, data: unknown): Promise<IDBValidKey> =>
  request('readwrite', (s) => s.put(JSON.stringify({id, name, t: Date.now(), data}), PREFIX + id));

export async function getProject(id: string): Promise<SavedProject | null> {
  const v = await request<string | undefined>('readonly', (s) => s.get(PREFIX + id));
  return v ? (JSON.parse(v) as SavedProject) : null;
}

export const deleteProject = (id: string): Promise<undefined> => request('readwrite', (s) => s.delete(PREFIX + id));

export async function listProjects(): Promise<SavedProject[]> {
  const d = await db;
  if (!d) return [];
  return new Promise((ok) => {
    const out: SavedProject[] = [];
    const q = d.transaction('p').objectStore('p').openCursor();
    q.onsuccess = () => {
      const c = q.result;
      if (!c) return ok(out.sort((a, b) => b.t - a.t));
      if (String(c.key).startsWith(PREFIX)) {
        try {
          out.push(JSON.parse(c.value as string) as SavedProject);
        } catch {
          /* registro inválido: ignora */
        }
      }
      c.continue();
    };
    q.onerror = () => ok(out);
  });
}
