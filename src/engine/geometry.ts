import type {BookmarkElement, Guide, Margins} from '../types/project';

export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Page { w: number; h: number }

/** Caixa que envolve um conjunto de elementos (sem considerar rotação). */
export const bbox = (u: BookmarkElement[]): Box => ({
  x0: Math.min(...u.map((e) => e.x)),
  y0: Math.min(...u.map((e) => e.y)),
  x1: Math.max(...u.map((e) => e.x + e.w)),
  y1: Math.max(...u.map((e) => e.y + e.h)),
});

export const move = (u: BookmarkElement[], dx: number, dy: number): void => {
  for (const e of u) {
    e.x = +(e.x + dx).toFixed(2);
    e.y = +(e.y + dy).toFixed(2);
  }
};

/**
 * Alinha/distribui "unidades" (grupos ou elementos soltos).
 * Uma unidade só é alinhada à página; várias são alinhadas ao conjunto.
 * Retorna uma mensagem quando a ação não é possível.
 */
export function alignUnits(a: string, units: BookmarkElement[][], page: Page): string | null {
  if (!units.length) return null;
  const B = units.map(bbox);
  const all: Box = {
    x0: Math.min(...B.map((b) => b.x0)), y0: Math.min(...B.map((b) => b.y0)),
    x1: Math.max(...B.map((b) => b.x1)), y1: Math.max(...B.map((b) => b.y1)),
  };
  const ref: Box = units.length > 1 ? all : {x0: 0, y0: 0, x1: page.w, y1: page.h};

  if (a === 'dh' || a === 'dv') {
    if (units.length < 3) return 'Selecione 3 ou mais itens';
    const h = a === 'dh';
    const k0: 'x0' | 'y0' = h ? 'x0' : 'y0';
    const k1: 'x1' | 'y1' = h ? 'x1' : 'y1';
    const order = units.map((u, i): [BookmarkElement[], Box] => [u, B[i]]).sort((p, q) => p[1][k0] - q[1][k0]);
    const total = order.reduce((t, [, b]) => t + b[k1] - b[k0], 0);
    const gap = (all[k1] - all[k0] - total) / (order.length - 1);
    let c = all[k0];
    for (const [u, b] of order) {
      move(u, h ? c - b.x0 : 0, h ? 0 : c - b.y0);
      c += b[k1] - b[k0] + gap;
    }
    return null;
  }
  if (a === 'cc') {
    const dx = (page.w - (all.x1 - all.x0)) / 2 - all.x0;
    const dy = (page.h - (all.y1 - all.y0)) / 2 - all.y0;
    units.forEach((u) => move(u, dx, dy));
    return null;
  }
  units.forEach((u, i) => {
    const b = B[i];
    let dx = 0, dy = 0;
    if (a === 'l') dx = ref.x0 - b.x0;
    if (a === 'r') dx = ref.x1 - b.x1;
    if (a === 'ch') dx = (ref.x0 + ref.x1 - b.x0 - b.x1) / 2;
    if (a === 't') dy = ref.y0 - b.y0;
    if (a === 'b') dy = ref.y1 - b.y1;
    if (a === 'cv') dy = (ref.y0 + ref.y1 - b.y0 - b.y1) / 2;
    move(u, dx, dy);
  });
  return null;
}

export interface SnapLine { a: 'v' | 'h'; p: number } // linha vertical (x = p) ou horizontal (y = p)
type Rect = {x: number; y: number; w: number; h: number};
const SNAP = 1.2; // distância (mm) de atração

const nearest = (vals: number[], ts: number[]): {d: number; t: number} | null => {
  let best: {d: number; t: number} | null = null;
  for (const v of vals) {
    for (const t of ts) {
      const d = t - v;
      if (Math.abs(d) < SNAP && (!best || Math.abs(d) < Math.abs(best.d))) best = {d, t};
    }
  }
  return best;
};

/**
 * Encaixe (snap) de um elemento arrastado a bordas, centro, margens, guias, grade (se `grid` for informado)
 * e às bordas/centros dos `others`. Devolve o deslocamento e as linhas de alinhamento (guias inteligentes).
 */
export function snapOffset(
  e: Rect,
  doc: {w: number; h: number; m: Margins},
  guides: Guide[],
  grid: number | null,
  others: Rect[] = []
): {dx: number; dy: number; lines: SnapLine[]} {
  const tx = [0, doc.w / 2, doc.w, doc.m.l, doc.w - doc.m.r, ...guides.filter((g) => g.a === 'v').map((g) => g.p), ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])];
  const ty = [0, doc.h / 2, doc.h, doc.m.t, doc.h - doc.m.b, ...guides.filter((g) => g.a === 'h').map((g) => g.p), ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])];
  const hx = nearest([e.x, e.x + e.w / 2, e.x + e.w], tx);
  const hy = nearest([e.y, e.y + e.h / 2, e.y + e.h], ty);
  let dx = hx ? hx.d : 0;
  let dy = hy ? hy.d : 0;
  if (!hx && grid) dx = Math.round(e.x / grid) * grid - e.x;
  if (!hy && grid) dy = Math.round(e.y / grid) * grid - e.y;
  const lines: SnapLine[] = [];
  if (hx) lines.push({a: 'v', p: hx.t});
  if (hy) lines.push({a: 'h', p: hy.t});
  return {dx, dy, lines};
}

/** Área segura: o documento menos as margens internas (independentes por lado). */
export const safeArea = (S: {w: number; h: number; m: Margins}): Box => ({x0: S.m.l, y0: S.m.t, x1: S.w - S.m.r, y1: S.h - S.m.b});

export const hasMargins = (m: Margins): boolean => m.l > 0 || m.r > 0 || m.t > 0 || m.b > 0;

/** O elemento passa da área segura? (sem margens, nunca avisa) */
export function outsideSafe(e: {x: number; y: number; w: number; h: number}, S: {w: number; h: number; m: Margins}): boolean {
  if (!hasMargins(S.m)) return false;
  const a = safeArea(S);
  return e.x < a.x0 - 0.01 || e.y < a.y0 - 0.01 || e.x + e.w > a.x1 + 0.01 || e.y + e.h > a.y1 + 0.01;
}

/**
 * Move as unidades para dentro da área segura. Quando uma unidade é maior que a área,
 * ela é alinhada à margem esquerda/superior. Devolve quantas unidades não cabem.
 */
export function fitUnits(units: BookmarkElement[][], area: Box): number {
  const shift = (lo: number, hi: number, a0: number, a1: number): number =>
    hi - lo > a1 - a0 || lo < a0 ? a0 - lo : hi > a1 ? a1 - hi : 0;
  let big = 0;
  for (const u of units) {
    const b = bbox(u);
    if (b.x1 - b.x0 > area.x1 - area.x0 || b.y1 - b.y0 > area.y1 - area.y0) big++;
    move(u, shift(b.x0, b.x1, area.x0, area.x1), shift(b.y0, b.y1, area.y0, area.y1));
  }
  return big;
}
