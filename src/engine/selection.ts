import type {BookmarkElement} from '../types/project';

/** Ids selecionados: o principal, os extras e todos os membros dos grupos tocados. */
export function selectedIds(els: BookmarkElement[], sel: string | null, ms: string[]): string[] {
  const byId = new Map(els.map((e) => [e.id, e]));
  const ids = new Set<string>([sel, ...ms].filter((x): x is string => !!x));
  const groups = new Set<string>();
  for (const i of ids) {
    const g = byId.get(i)?.g;
    if (g) groups.add(g);
  }
  for (const e of els) if (e.g && groups.has(e.g)) ids.add(e.id);
  return [...ids].filter((i) => byId.has(i));
}

/** Agrupa os ids em "unidades": um grupo conta como uma unidade. */
export function groupUnits(els: BookmarkElement[], ids: string[]): BookmarkElement[][] {
  const byId = new Map(els.map((e) => [e.id, e]));
  const units = new Map<string, BookmarkElement[]>();
  for (const i of ids) {
    const e = byId.get(i);
    if (!e) continue;
    const k = e.g || i;
    const u = units.get(k);
    if (u) u.push(e);
    else units.set(k, [e]);
  }
  return [...units.values()];
}

/** Alterna um elemento (ou o grupo dele) na seleção; devolve a nova lista (o último é o principal). */
export function toggleIds(els: BookmarkElement[], current: string[], e: BookmarkElement): string[] {
  const rm = e.g ? els.filter((x) => x.g === e.g).map((x) => x.id) : [e.id];
  return current.includes(e.id) ? current.filter((i) => !rm.includes(i)) : [...current, ...rm];
}
