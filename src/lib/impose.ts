import type {Project} from '../types/project';

export interface ImposeOptions {
  m: number; // margem da folha (mm)
  g: number; // espaçamento (mm)
  b: number; // sangria (mm)
  q: number; // quantidade total (0 = folha cheia)
  cm: boolean; // marcas de corte
  cut: boolean; // contorno de corte (linha fina ao redor do marca-páginas)
}
export interface Plan {
  n: number; c: number; r: number; W: number; H: number; rot: number;
  iw: number; ih: number; m: number; g: number; b: number; cw: number; ch: number;
}
export interface Sheets { p: Plan; out: string[] }

/** Melhor aproveitamento da A4 (retrato/paisagem, com ou sem giro de 90°), sem reduzir o marca-páginas. */
export function plan(o: ImposeOptions, S: Project): Plan {
  const {m, g, b} = o;
  const cw = S.w + 2 * b;
  const ch = S.h + 2 * b;
  let best: Plan = {n: 0, c: 0, r: 0, W: 0, H: 0, rot: 0, iw: 0, ih: 0, m: 0, g: 0, b: 0, cw: 0, ch: 0};
  for (const [W, H] of [[210, 297], [297, 210]]) {
    for (const rot of [0, 1]) {
      const iw = rot ? ch : cw;
      const ih = rot ? cw : ch;
      const c = Math.floor((W - 2 * m + g) / (iw + g));
      const r = Math.floor((H - 2 * m + g) / (ih + g));
      if (c > 0 && r > 0 && c * r > best.n) best = {n: c * r, c, r, W, H, rot, iw, ih, m, g, b, cw, ch};
    }
  }
  return best;
}

function marks(X: number, Y: number, p: Plan, S: Project): string {
  const x0 = X + p.b, y0 = Y + p.b;
  const tw = p.rot ? S.h : S.w, th = p.rot ? S.w : S.h;
  const o = p.b + 1, L = 3;
  let s = '';
  for (const x of [x0, x0 + tw]) {
    for (const y of [y0, y0 + th]) {
      const sx = x === x0 ? -1 : 1, sy = y === y0 ? -1 : 1;
      s += `<path d="M${x + sx * o} ${y}h${sx * L}M${x} ${y + sy * o}v${sy * L}" stroke="#000" stroke-width=".15" fill="none"/>`;
    }
  }
  return s;
}

function cutLine(X: number, Y: number, p: Plan, S: Project): string {
  const tw = p.rot ? S.h : S.w;
  const th = p.rot ? S.w : S.h;
  return `<rect x="${X + p.b}" y="${Y + p.b}" width="${tw}" height="${th}" fill="none" stroke="#ff00ff" stroke-width=".1"/>`;
}

/** Gera uma folha SVG (A4, em mm) por página; `art(b)` desenha a arte com sangria b. */
export function sheets(o: ImposeOptions, S: Project, art: (b: number) => string): Sheets {
  const p = plan(o, S);
  if (!p.n) return {p, out: []};
  const tot = o.q || p.n;
  const k = Math.ceil(tot / p.n);
  const out: string[] = [];
  for (let s = 0; s < k; s++) {
    const q = Math.min(p.n, tot - s * p.n);
    let body = '';
    for (let i = 0; i < q; i++) {
      const X = p.m + (i % p.c) * (p.iw + p.g);
      const Y = p.m + Math.floor(i / p.c) * (p.ih + p.g);
      const cell = `<svg width="${p.cw}" height="${p.ch}" viewBox="${-p.b} ${-p.b} ${p.cw} ${p.ch}">${art(p.b)}</svg>`;
      body += p.rot ? `<g transform="translate(${X + p.ch} ${Y}) rotate(90)">${cell}</g>` : `<g transform="translate(${X} ${Y})">${cell}</g>`;
      if (o.cm) body += marks(X, Y, p, S);
      if (o.cut) body += cutLine(X, Y, p, S);
    }
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.W}mm" height="${p.H}mm" viewBox="0 0 ${p.W} ${p.H}"><rect width="${p.W}" height="${p.H}" fill="#fff"/>${body}</svg>`);
  }
  return {p, out};
}

export const describe = (p: Plan, sheetCount: number): string =>
  p.n
    ? `${p.n} por folha (${p.c}×${p.r}${p.rot ? ', girado 90°' : ''}, ${p.W > p.H ? 'paisagem' : 'retrato'}) · ${sheetCount} folha(s)`
    : 'O marca-páginas não cabe na A4 com estas margens.';
