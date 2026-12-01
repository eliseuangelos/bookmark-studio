export type FitMode = 'screen' | 'width';
export const MIN_ZOOM = 0.5;

/** Zoom (px por mm) para o documento caber na área visível, com 48 px de respiro: na tela toda ou só na largura. */
export function fitZoom(view: {w: number; h: number}, doc: {w: number; h: number}, mode: FitMode): number {
  const byWidth = (view.w - 48) / doc.w;
  return Math.max(MIN_ZOOM, mode === 'width' ? byWidth : Math.min(byWidth, (view.h - 48) / doc.h));
}
