import {uid} from '../lib/model';
import type {BookmarkElement} from '../types/project';

/** Move um elemento uma posição na ordem de empilhamento (`up` = para frente). */
export function moveLayer(els: BookmarkElement[], id: string, dir: 'up' | 'down'): boolean {
  const i = els.findIndex((e) => e.id === id);
  const j = dir === 'up' ? i + 1 : i - 1;
  if (i < 0 || j < 0 || j >= els.length) return false;
  [els[i], els[j]] = [els[j], els[i]];
  return true;
}

export function toggleFlag(e: BookmarkElement, k: 'hide' | 'lock'): void {
  e[k] = e[k] ? 0 : 1;
}

/** Cópia deslocada 3 mm, fora de qualquer grupo. */
export function duplicateOne(e: BookmarkElement): BookmarkElement {
  const c: BookmarkElement = {...e, id: uid(), x: e.x + 3, y: e.y + 3, name: e.name + ' cópia'};
  delete c.g;
  return c;
}

/** Clones para colar/duplicar: novos ids, deslocados 3 mm; cada grupo vira um novo grupo. */
export function cloneForPaste(a: BookmarkElement[]): BookmarkElement[] {
  const groups = new Map<string, string>();
  return a.map((o) => {
    const n: BookmarkElement = {...o, id: uid(), x: o.x + 3, y: o.y + 3};
    if (o.g) {
      if (!groups.has(o.g)) groups.set(o.g, 'g' + uid());
      n.g = groups.get(o.g);
    }
    return n;
  });
}

/** Agrupa os ids informados e devolve o id do novo grupo. */
export function setGroup(els: BookmarkElement[], ids: string[]): string {
  const g = 'g' + uid();
  for (const e of els) if (ids.includes(e.id)) e.g = g;
  return g;
}

export function ungroup(els: BookmarkElement[], ids: string[]): void {
  for (const e of els) if (ids.includes(e.id)) delete e.g;
}

export const removeIds = (els: BookmarkElement[], ids: string[]): BookmarkElement[] => els.filter((e) => !ids.includes(e.id));

const NUMERIC = new Set(['fw', 'wrap']);
const CROP_PAIR: Record<string, 'cl' | 'cr' | 'ct' | 'cb'> = {cl: 'cr', cr: 'cl', ct: 'cb', cb: 'ct'};

/** Altera uma propriedade pelo nome (peso da fonte e quebra de linhas são sempre numéricos). */
export function setElementProp(e: BookmarkElement, k: string, v: string | number): void {
  let val: string | number = NUMERIC.has(k) ? +v : v;
  const partner = CROP_PAIR[k];
  if (partner) val = Math.max(0, Math.min(+val || 0, 0.95 - e[partner])); // o recorte nunca consome a imagem toda
  (e as unknown as Record<string, string | number>)[k] = val;
}
