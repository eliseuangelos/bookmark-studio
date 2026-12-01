/** Comandos de caminho usados na conversão de texto em curvas (coordenadas absolutas). */
export type Cmd = ['M', number, number] | ['L', number, number] | ['Q', number, number, number, number] | ['Z'];
export interface Bounds { x0: number; y0: number; x1: number; y1: number }

/** Aplica uma transformação a todos os pontos. */
export function mapPoints(cmds: Cmd[], f: (x: number, y: number) => [number, number]): Cmd[] {
  return cmds.map((c): Cmd => {
    if (c[0] === 'Z') return ['Z'];
    if (c[0] === 'Q') {
      const [cx, cy] = f(c[1], c[2]);
      const [x, y] = f(c[3], c[4]);
      return ['Q', cx, cy, x, y];
    }
    const [x, y] = f(c[1], c[2]);
    return [c[0], x, y];
  });
}

/** Gira em graus (sentido horário na tela) em torno de (cx, cy). */
export function rotate(cmds: Cmd[], deg: number, cx: number, cy: number): Cmd[] {
  const a = (deg * Math.PI) / 180;
  const co = Math.cos(a);
  const si = Math.sin(a);
  return mapPoints(cmds, (x, y) => [cx + (x - cx) * co - (y - cy) * si, cy + (x - cx) * si + (y - cy) * co]);
}

/** Caixa exata do caminho (considera os extremos das curvas quadráticas). */
export function bounds(cmds: Cmd[]): Bounds | null {
  let b: Bounds | null = null;
  const add = (x: number, y: number): void => {
    b = b ? {x0: Math.min(b.x0, x), y0: Math.min(b.y0, y), x1: Math.max(b.x1, x), y1: Math.max(b.y1, y)} : {x0: x, y0: y, x1: x, y1: y};
  };
  const extremo = (p0: number, p1: number, p2: number): number | null => {
    const den = p0 - 2 * p1 + p2;
    if (Math.abs(den) < 1e-12) return null;
    const t = (p0 - p1) / den;
    return t > 0 && t < 1 ? (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2 : null;
  };
  let px = 0, py = 0, sx = 0, sy = 0;
  for (const c of cmds) {
    if (c[0] === 'M') { px = sx = c[1]; py = sy = c[2]; add(px, py); }
    else if (c[0] === 'L') { px = c[1]; py = c[2]; add(px, py); }
    else if (c[0] === 'Q') {
      const ex = extremo(px, c[1], c[3]);
      if (ex !== null) add(ex, py);
      const ey = extremo(py, c[2], c[4]);
      if (ey !== null) add(px, ey);
      px = c[3]; py = c[4]; add(px, py);
    } else { px = sx; py = sy; }
  }
  return b;
}

const num = (n: number, o: number): string => String(+(n - o).toFixed(3) || 0);

/** Texto `d` de um <path>, com a origem deslocada para (ox, oy) e 3 casas decimais. */
export function toD(cmds: Cmd[], ox = 0, oy = 0): string {
  return cmds
    .map((c) => {
      if (c[0] === 'Z') return 'Z';
      if (c[0] === 'Q') return `Q${num(c[1], ox)} ${num(c[2], oy)} ${num(c[3], ox)} ${num(c[4], oy)}`;
      return `${c[0]}${num(c[1], ox)} ${num(c[2], oy)}`;
    })
    .join(' ');
}
