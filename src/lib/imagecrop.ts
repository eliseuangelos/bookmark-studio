export interface CropInput {
  x: number; y: number; w: number; h: number; // caixa na página (mm)
  iw: number; ih: number; // tamanho original da imagem (px)
  cl: number; ct: number; cr: number; cb: number; // recorte de cada lado (fração 0–1)
  fit: 'cover' | 'contain';
  pos: string; // xMidYMid, xMinYMid...
}
export interface Rect { x: number; y: number; w: number; h: number }
export interface Placement extends Rect { clip: Rect }

/**
 * Onde desenhar a imagem inteira para que só a parte recortada apareça na caixa (cobrir ou conter, com o foco `pos`),
 * e o retângulo de recorte (região visível ∩ caixa). Retorna null quando não há recorte ou o tamanho original é desconhecido.
 */
export function imagePlacement(e: CropInput): Placement | null {
  if (!(e.iw > 0 && e.ih > 0) || !(e.cl || e.ct || e.cr || e.cb)) return null;
  const cx = e.cl * e.iw;
  const cy = e.ct * e.ih;
  const cw = (1 - e.cl - e.cr) * e.iw;
  const ch = (1 - e.ct - e.cb) * e.ih;
  if (!(cw > 0 && ch > 0)) return null;
  const s = e.fit === 'contain' ? Math.min(e.w / cw, e.h / ch) : Math.max(e.w / cw, e.h / ch);
  const rw = cw * s;
  const rh = ch * s;
  const ax = e.pos.includes('xMin') ? 0 : e.pos.includes('xMax') ? 1 : 0.5;
  const ay = e.pos.includes('YMin') ? 0 : e.pos.includes('YMax') ? 1 : 0.5;
  const rx = e.x + (e.w - rw) * ax;
  const ry = e.y + (e.h - rh) * ay;
  const x0 = Math.max(rx, e.x), y0 = Math.max(ry, e.y);
  const x1 = Math.min(rx + rw, e.x + e.w), y1 = Math.min(ry + rh, e.y + e.h);
  return {x: rx - cx * s, y: ry - cy * s, w: e.iw * s, h: e.ih * s, clip: {x: x0, y: y0, w: x1 - x0, h: y1 - y0}};
}
