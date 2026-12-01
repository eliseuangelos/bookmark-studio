export type ElementType = 'text' | 'rect' | 'ellipse' | 'image' | 'line' | 'arrow' | 'star' | 'path';

export interface BookmarkElement {
  id: string; t: ElementType; name: string;
  x: number; y: number; w: number; h: number; r: number; op: number;
  fill: string; stroke: string; sw: number; rx: number;
  text: string; fs: number; fw: number; ff: string; al: 'start' | 'middle' | 'end';
  fst: 'normal' | 'italic'; td: 'none' | 'underline'; ls: number; lh: number;
  fit: 'cover' | 'contain'; pos: string; href: string;
  d: string; pw: number; ph: number; // caminho vetorial (texto convertido em curvas)
  iw: number; ih: number; cl: number; ct: number; cr: number; cb: number; // imagem: tamanho original e recorte (fração de cada lado)
  wrap: 0 | 1; // quebra automática de linhas pela largura da caixa
  shd: 'none' | 'drop'; shc: string; shx: number; shy: number; sha: number; // sombra do texto
  hide: 0 | 1; lock: 0 | 1; g?: string;
}
/** Margens internas (mm), independentes por lado: esquerda, direita, topo e base. */
export interface Margins { l: number; r: number; t: number; b: number }
export interface Guide { a: 'h' | 'v'; p: number }
export interface BackgroundImage { href: string; fit: 'slice' | 'meet' }
export interface Project {
  w: number; h: number; bg: string; m: Margins; gs: number;
  gd: Guide[]; bi: BackgroundImage | null; els: BookmarkElement[];
}
