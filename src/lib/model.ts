import type {BookmarkElement, ElementType, Guide, Margins, Project} from '../types/project';
import {F} from './fonts';

type Raw = Record<string, unknown>;

const TYPES: readonly string[] = ['text', 'rect', 'ellipse', 'image', 'line', 'arrow', 'star', 'path'];
const HEX = /^#[0-9a-f]{6}$/i;
const IMG = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[\w+\/=]+$/;
const BG_IMG = /^data:image\/(png|jpeg|webp);base64,[\w+\/=]+$/;
const POS = /^x(Min|Mid|Max)Y(Min|Mid|Max)$/;
const PATH_D = /^[MLQZ\d\s.,-]*$/; // só os comandos que o app gera
const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);

export const uid = (): string => 'e' + Math.random().toString(36).slice(2, 8);

/** Cria um elemento com valores padrão. */
export const mk = (t: ElementType, o: Partial<BookmarkElement> = {}): BookmarkElement => ({
  id: uid(), t, name: t, x: 5, y: 5, w: 20, h: 20, r: 0, op: 1,
  fill: '#1D4263', stroke: '#000000', sw: 0, rx: 0,
  text: 'Texto', fs: 6, fw: 400, ff: 'Inter', al: 'start',
  fit: 'cover', href: '', hide: 0, lock: 0, d: '', pw: 1, ph: 1, iw: 0, ih: 0, cl: 0, ct: 0, cr: 0, cb: 0,
  fst: 'normal', td: 'none', ls: 0, lh: 1.2, pos: 'xMidYMid',
  wrap: 1, shd: 'none', shc: '#000000', shx: 0.5, shy: 0.5, sha: 0.5,
  ...o,
});

export const blank = (): Project => ({w: 50, h: 150, bg: '#FFFFFF', m: {l: 5, r: 5, t: 5, b: 5}, gs: 5, gd: [], bi: null, els: []});

function cleanElement(e: Raw): BookmarkElement {
  const d = mk(e.t as ElementType);
  const dd = d as unknown as Raw;
  for (const k of Object.keys(dd)) {
    const v = e[k];
    if (k !== 'id' && typeof v === typeof dd[k] && (typeof v !== 'number' || isFinite(v))) dd[k] = v;
  }
  if (!isHex(d.fill)) d.fill = '#1D4263';
  if (!isHex(d.stroke)) d.stroke = '#000000';
  if (d.ff === 'Serif') d.ff = 'Lora';
  if (d.ff === 'Mono') d.ff = 'IBM Plex Mono';
  if (!F[d.ff]) d.ff = 'Inter';
  if (!['start', 'middle', 'end'].includes(d.al)) d.al = 'start';
  if (d.fit !== 'contain') d.fit = 'cover';
  if (!['normal', 'italic'].includes(d.fst)) d.fst = 'normal';
  if (!['none', 'underline'].includes(d.td)) d.td = 'none';
  if (!POS.test(d.pos)) d.pos = 'xMidYMid';
  if (!PATH_D.test(d.d)) d.d = '';
  if (!(d.pw > 0)) d.pw = 1;
  if (!(d.ph > 0)) d.ph = 1;
  const side = (v: number): number => Math.min(Math.max(v, 0), 0.95);
  d.cl = side(d.cl); d.cr = Math.min(side(d.cr), 0.95 - d.cl);
  d.ct = side(d.ct); d.cb = Math.min(side(d.cb), 0.95 - d.ct);
  d.iw = Math.max(0, d.iw); d.ih = Math.max(0, d.ih);
  d.hide = d.hide ? 1 : 0;
  d.lock = d.lock ? 1 : 0;
  d.wrap = 'wrap' in e ? (d.wrap ? 1 : 0) : 0; // projetos antigos não quebravam linhas
  if (!['none', 'drop'].includes(d.shd)) d.shd = 'none';
  if (!isHex(d.shc)) d.shc = '#000000';
  d.sha = Math.min(1, Math.max(0, d.sha));
  if (typeof e.g === 'string' && /^g[\w-]{1,24}$/.test(e.g)) d.g = e.g; // preserva grupos
  return d;
}

/** Aceita a margem única de versões antigas (número) ou os quatro lados; valores inválidos viram 0. */
function cleanMargins(v: unknown): Margins {
  const n = (x: unknown): number => {
    const k = Number(x);
    return Number.isFinite(k) && k > 0 ? k : 0;
  };
  if (v && typeof v === 'object') {
    const r = v as Raw;
    return {l: n(r.l), r: n(r.r), t: n(r.t), b: n(r.b)};
  }
  const k = n(v);
  return {l: k, r: k, t: k, b: k};
}

/** Valida/sanitiza um projeto vindo de JSON ou do armazenamento local. */
export function clean(input: unknown): Project | null {
  const o = input as Raw | null;
  if (!o || !(Number(o.w) > 0) || !(Number(o.h) > 0) || !Array.isArray(o.els)) return null;
  const bi = o.bi as Raw | null | undefined;
  const gd: Guide[] = Array.isArray(o.gd)
    ? (o.gd as Raw[])
        .filter((g) => g && (g.a === 'v' || g.a === 'h') && isFinite(Number(g.p)))
        .map((g) => ({a: g.a as 'h' | 'v', p: Number(g.p)}))
    : [];
  return {
    w: Number(o.w),
    h: Number(o.h),
    m: cleanMargins(o.m),
    gs: Number(o.gs) || 5,
    gd,
    bi: bi && typeof bi.href === 'string' && BG_IMG.test(bi.href) ? {href: bi.href, fit: bi.fit === 'meet' ? 'meet' : 'slice'} : null,
    bg: isHex(o.bg) ? o.bg : '#FFFFFF',
    els: (o.els as Raw[])
      .filter((e) => e && TYPES.includes(e.t as string) && (e.t !== 'image' || (typeof e.href === 'string' && IMG.test(e.href))))
      .map(cleanElement),
  };
}
