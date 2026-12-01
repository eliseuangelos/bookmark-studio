/**
 * Controlador do editor: guarda o estado do projeto, o histórico, a seleção e os gestos de ponteiro,
 * e conversa com a interface React pelo store (`publish`/`register`).
 * Desenho (render), regras de edição (actions/geometry/selection), histórico e IndexedDB ficam em módulos próprios.
 */
import {$ as $dom} from '../lib/dom';
import {dl} from '../lib/download';
import {loadFont} from '../lib/fontcache';
import {fontKey} from '../lib/fonts';
import {lineWidth, textToCurves as outlineText} from '../lib/glyphs';
import {fontMeasurer, missingFonts} from '../lib/measure';
import {blank, clean, mk, uid} from '../lib/model';
import {bounds, mapPoints, rotate, toD} from '../lib/pathdata';
import type {Cmd} from '../lib/pathdata';
import {ADD_DEFAULTS, TPL} from '../lib/templates';
import type {AddKind} from '../lib/templates';
import {UNIT_MM} from '../lib/units';
import {fitZoom} from '../lib/zoom';
import type {FitMode} from '../lib/zoom';
import {docx} from '../export/docx';
import {mkpdf} from '../export/pdf';
import type {BookmarkElement, Project} from '../types/project';
import {publish, register} from '../store/editorStore';
import type {Projects, PtrEv, ViewState} from '../store/editorStore';
import {showToast} from '../store/uiStore';
import {cloneForPaste, duplicateOne, moveLayer, removeIds, setElementProp, setGroup, toggleFlag, ungroup} from './actions';
import {alignUnits, fitUnits, safeArea, snapOffset} from './geometry';
import type {SnapLine} from './geometry';
import {History} from './history';
import {deleteProject, getProject, listProjects, loadCurrent, newId, putProject, saveCurrent} from './persistence';
import {art as renderArt, overlay, syncTextHeights, textLines} from './render';
import {groupUnits, selectedIds, toggleIds} from './selection';

const $ = <T extends HTMLElement = HTMLInputElement>(s: string): T => $dom<T>(s);
const tg = (ev: {target: EventTarget | null}): HTMLInputElement => ev.target as HTMLInputElement;

interface Drag {
  e: BookmarkElement; h: string | undefined; p: number; q: number;
  x: number; y: number; w: number; hh: number;
  o: [BookmarkElement, number, number][]; m?: number;
}
interface GuideDrag { i: number; m: number }

// ---------------------------------------------------------------- estado
export let S: Project = blank();
let sel: string | null = null; // elemento principal
let MS: string[] = []; // seleção extra
let zoom = 3; // px por mm
let clip: BookmarkElement[] | null = null;
let dirty = false; // edição contínua (um passo de histórico por edição)
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let dr: Drag | null = null;
let gdr: GuideDrag | null = null;
let view: ViewState = {grid: false, margins: true, snap: true, hide: false, lock: false, unit: 'mm'};
let ratio = 1; // proporção do documento (bloqueio)
let currentProject: string | null = null;
let SVG = '';
let EV = 0;
let PV = 0;
const hist = new History();

export const toast = (m: string): void => showToast(m);
const get = (id: string | null | undefined): BookmarkElement | undefined => S.els.find((e) => e.id === id);
const SL = (): string[] => selectedIds(S.els, sel, MS);
const un = (): BookmarkElement[][] => groupUnits(S.els, SL());
const pick = (e: BookmarkElement): void => { sel = e.id; MS = []; };
const tog = (e: BookmarkElement): void => {
  const n = toggleIds(S.els, SL(), e);
  sel = n[n.length - 1] || null;
  MS = n.slice(0, -1);
};
const snap = (): void => hist.push(S);

// ---------------------------------------------------------------- publicação para a interface
export const art = (b = 0, u = 0, f = 0): string => renderArt(S, b, !!u, !!f, fontMeasurer);

function emit(): void {
  publish({v: ++EV, pv: PV, S, sel, ids: SL(), zoom, svg: SVG, view, canUndo: hist.canUndo, canRedo: hist.canRedo});
}
const sizeJobs = new Set<string>();
/** Descobre o tamanho original das imagens antigas (necessário para o recorte). */
function loadMissingImageSizes(): void {
  for (const e of S.els) {
    if (e.t !== 'image' || (e.iw > 0 && e.ih > 0) || sizeJobs.has(e.id)) continue;
    sizeJobs.add(e.id);
    const im = new Image();
    im.onload = () => {
      if (im.naturalWidth > 0) { e.iw = im.naturalWidth; e.ih = im.naturalHeight; draw(); save(); }
    };
    im.src = e.href;
  }
}
const fontJobs = new Set<string>();
/** Pede as fontes dos textos com quebra automática; ao chegarem, redesenha com as medidas reais. */
function loadMissingFonts(): void {
  for (const {id, weight} of missingFonts(S.els)) {
    const k = `${id}:${weight}`;
    if (fontJobs.has(k)) continue; // já pedida (se falhou, não insiste: usa a estimativa)
    fontJobs.add(k);
    loadFont(id, weight).then(() => draw()).catch(() => undefined);
  }
}
function draw(): void {
  loadMissingFonts();
  loadMissingImageSizes();
  syncTextHeights(S, fontMeasurer);
  const selected = SL().map((i) => get(i)).filter((x): x is BookmarkElement => !!x);
  SVG = art(0, 1) + overlay(S, {selected, primary: get(sel), grid: view.grid, margins: view.margins, hideHelpers: view.hide, smart});
  emit();
}
/** Recarrega os campos dos painéis (mudança de seleção ou de projeto). */
function props(): void { PV++; emit(); }

function save(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await saveCurrent(S); toast('Salvo localmente'); } catch { toast('Erro ao salvar (armazenamento cheio?)'); }
  }, 600);
}
function after(): void {
  if (!get(sel)) sel = null;
  MS = MS.filter((i) => get(i));
  props(); draw(); save();
}
function undo(): void { const p = hist.undo(S); if (p) { S = p; after(); } }
function redo(): void { const p = hist.redo(S); if (p) { S = p; after(); } }

function fit(mode: FitMode = 'screen'): void {
  const s = $('#sg');
  zoom = fitZoom({w: s.clientWidth, h: s.clientHeight}, S, mode);
  draw();
}
function zoomOp(op: 'in' | 'out' | 'fit' | 'width' | 'one'): void {
  if (op === 'fit' || op === 'width') return fit(op === 'fit' ? 'screen' : 'width');
  zoom = op === 'one' ? 3.7795 : Math.min(20, Math.max(0.5, zoom * (op === 'in' ? 1.25 : 0.8)));
  draw();
}

// ---------------------------------------------------------------- elementos
function add(e: BookmarkElement): void { snap(); S.els.push(e); sel = e.id; MS = []; props(); draw(); save(); }
function dup(e: BookmarkElement): void { const c = duplicateOne(e); S.els.push(c); sel = c.id; MS = []; }
function align(a: string): void { const msg = alignUnits(a, un(), S); if (msg) toast(msg); }
function grp(on: boolean): void {
  const ids = SL();
  if (on) {
    if (un().length < 2) return toast('Selecione 2 ou mais itens');
    setGroup(S.els, ids);
    toast('Agrupado');
  } else {
    ungroup(S.els, ids);
    toast('Desagrupado');
  }
}
function paste(a: BookmarkElement[]): void {
  snap();
  const ns = cloneForPaste(a);
  S.els.push(...ns);
  clip = JSON.parse(JSON.stringify(ns)) as BookmarkElement[];
  sel = ns[ns.length - 1].id;
  MS = ns.slice(0, -1).map((n) => n.id);
  props(); draw(); save();
}

export function setProp(k: string, v: string | number): void {
  const e = get(sel);
  if (!e) return;
  if (!dirty) { snap(); dirty = true; }
  setElementProp(e, k, v);
  draw(); save();
}
export function endEdit(): void { dirty = false; }
export function act(kind: 'al' | 'rot' | 'grp', val: string | number): void {
  if (!get(sel)) return;
  snap();
  if (kind === 'rot') SL().forEach((i) => { const m = get(i); if (m) m.r = +val; });
  else if (kind === 'grp') grp(val === 'gp');
  else align(String(val));
  props(); draw(); save();
}
export function layerAction(a: string, id: string): void {
  const e = get(id);
  if (!e) return;
  if (a === 's' || a === 'm') {
    if (a === 'm') tog(e); else pick(e);
    props(); draw();
    return;
  }
  snap();
  if (a === 'u') moveLayer(S.els, id, 'up');
  if (a === 'd') moveLayer(S.els, id, 'down');
  if (a === 'h') toggleFlag(e, 'hide');
  if (a === 'l') toggleFlag(e, 'lock');
  if (a === 'c') dup(e);
  if (a === 'x') { S.els = removeIds(S.els, [id]); if (sel === id) sel = null; }
  props(); draw(); save();
}

// ---------------------------------------------------------------- ponteiro (canvas, réguas e guias)
const pt = (ev: PtrEv): [number, number] => {
  const r = $('#cv').getBoundingClientRect();
  return [(ev.clientX - r.left) / zoom, (ev.clientY - r.top) / zoom];
};
let smart: SnapLine[] = []; // guias inteligentes, visíveis só durante o arraste
function sn(e: BookmarkElement): void {
  const g = Math.max(1, S.gs || 5);
  const picked = SL();
  const others = S.els.filter((m) => !m.hide && !picked.includes(m.id));
  const {dx, dy, lines} = snapOffset(e, S, S.gd || [], view.grid ? g : null, others);
  e.x += dx;
  e.y += dy;
  smart = lines;
}
export function pointerDown(ev: PtrEv): void {
  const t = tg(ev);
  const gd = t.dataset.gd;
  if (gd != null) { gdr = {i: +gd, m: 0}; $('#cv').setPointerCapture(ev.pointerId); return; }
  const g = t.closest<HTMLElement>('[data-id]');
  const h = t.dataset.h;
  const e = h ? get(sel) : g ? get(g.dataset.id) : undefined;
  if (!e || e.lock) { sel = null; MS = []; props(); draw(); return; }
  if (!h) {
    if (ev.shiftKey || ev.ctrlKey) tog(e);
    else if (!SL().includes(e.id)) pick(e);
    else { const c = SL(); sel = e.id; MS = c.filter((i) => i !== e.id); }
    props();
  }
  if (!SL().includes(e.id)) { draw(); return; }
  const [p, q] = pt(ev);
  dr = {
    e, h, p, q, x: e.x, y: e.y, w: e.w, hh: e.h,
    o: SL().flatMap((i) => { const m = get(i); return m ? [[m, m.x, m.y] as [BookmarkElement, number, number]] : []; }),
  };
  $('#cv').setPointerCapture(ev.pointerId);
  draw();
}
export function pointerMove(ev: PtrEv): void {
  if (!dr) return;
  const [p, q] = pt(ev);
  const e = dr.e;
  if (!dr.m) { snap(); dr.m = 1; }
  if (dr.h) {
    e.w = +Math.max(2, dr.w + p - dr.p).toFixed(2);
    if (e.t !== 'text') e.h = +Math.max(2, dr.hh + q - dr.q).toFixed(2);
  } else {
    e.x = dr.x + p - dr.p;
    e.y = dr.y + q - dr.q;
    if (view.snap) sn(e); else smart = [];
    const dx = e.x - dr.x;
    const dy = e.y - dr.y;
    dr.o.forEach(([m, x, y]) => { m.x = +(x + dx).toFixed(2); m.y = +(y + dy).toFixed(2); });
  }
  draw();
}
export function pointerUp(): void { if (dr) { dr = null; smart = []; props(); draw(); save(); } }
export function dblClick(ev: {target: EventTarget | null}): void {
  const g = tg(ev).closest<HTMLElement>('[data-id]');
  const e = g && get(g.dataset.id);
  if (e && e.t === 'text') {
    sel = e.id;
    props(); draw();
    setTimeout(() => { const t = $('#pr textarea'); if (t) { t.focus(); t.select(); } }, 0);
  }
}
export function guideNew(a: 'h' | 'v', ev: PtrEv): void {
  S.gd = S.gd || [];
  snap();
  S.gd.push({a, p: -5});
  gdr = {i: S.gd.length - 1, m: 1};
  tg(ev).setPointerCapture(ev.pointerId);
}
addEventListener('pointermove', (ev) => {
  if (!gdr) return;
  const g = S.gd[gdr.i];
  const r = $('#cv').getBoundingClientRect();
  if (!gdr.m) { snap(); gdr.m = 1; }
  g.p = +(g.a === 'h' ? (ev.clientY - r.top) / zoom : (ev.clientX - r.left) / zoom).toFixed(2);
  draw();
});
addEventListener('pointerup', (ev) => {
  if (!gdr) return;
  const g = S.gd[gdr.i];
  const sr = $('#sg').getBoundingClientRect();
  const fora = g.p < 0 || g.p > (g.a === 'h' ? S.h : S.w) || (g.a === 'h' ? ev.clientY < sr.top : ev.clientX < sr.left);
  if (fora) S.gd.splice(gdr.i, 1); // arrastada de volta para a régua
  gdr = null;
  draw(); save();
});

// ---------------------------------------------------------------- documento, imagens e arquivos
const UNIT_FACTOR = (): number => UNIT_MM[view.unit];
function setDoc(k: 'w' | 'h' | 'ml' | 'mr' | 'mt' | 'mb' | 'gs' | 'bg', v: number | string): void {
  if (!dirty) { snap(); dirty = true; }
  if (k === 'bg') S.bg = String(v);
  else if (k === 'w' || k === 'h') {
    S[k] = Math.max(10, (+v || 0) * UNIT_FACTOR());
    if (view.lock) {
      const q = k === 'w' ? 'h' : 'w';
      S[q] = Math.max(10, k === 'w' ? S.w / ratio : S.h * ratio);
    }
  } else if (k === 'gs') S.gs = Math.max(1, +v || 0);
  else {
    const n = Math.max(0, +v || 0);
    S.m = {l: k === 'ml' ? n : S.m.l, r: k === 'mr' ? n : S.m.r, t: k === 'mt' ? n : S.m.t, b: k === 'mb' ? n : S.m.b};
  }
  draw(); save();
}
function setView<K extends keyof ViewState>(k: K, v: ViewState[K]): void {
  view = {...view, [k]: v} as ViewState;
  if (k === 'lock') ratio = S.w / S.h;
  draw();
}
function orient(): void { snap(); [S.w, S.h] = [S.h, S.w]; after(); fit(); }
function template(name: string): void {
  const t = TPL[name];
  if (!t) return;
  snap(); S = t(); sel = null; after(); fit();
}
function newProject(): void {
  if (S.els.length && !confirm('Iniciar novo projeto? (Desfazer disponível)')) return;
  snap(); S = blank(); sel = null; after(); fit();
}
function openJson(file: File): void {
  if (file.size > 5e7) return;
  void file.text().then((t) => {
    let o: Project | null = null;
    try { o = clean(JSON.parse(t)); } catch { /* JSON inválido */ }
    if (!o) { toast('JSON inválido'); return; }
    snap(); S = o; sel = null; after(); fit();
  });
}
const saveJson = (): void => dl('projeto.bookmark.json', JSON.stringify(S), 'application/json');
const exportSvg = (): void =>
  dl('marca-paginas.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${S.w}mm" height="${S.h}mm" viewBox="0 0 ${S.w} ${S.h}">${art()}</svg>`, 'image/svg+xml');

function addImages(fs: FileList | File[] | null): void {
  for (const f of [...(fs || [])]) {
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type) || f.size > 8e6) { toast('Use PNG/JPG/WebP/SVG até 8 MB'); continue; }
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const w = Math.max(5, Math.min(S.w - S.m.l - S.m.r, 40));
        const ratioImg = im.width && im.height ? im.height / im.width : 1;
        add(mk('image', {name: f.name.slice(0, 30), x: S.m.l, y: S.m.t, w, h: +(w * ratioImg).toFixed(2), iw: im.naturalWidth, ih: im.naturalHeight, href: r.result as string}));
      };
      im.src = r.result as string;
    };
    r.readAsDataURL(f);
  }
}
function bgImage(f: File): void {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 8e6) { toast('Use PNG/JPG/WebP até 8 MB'); return; }
  const r = new FileReader();
  r.onload = () => { snap(); S.bi = {href: r.result as string, fit: 'slice'}; draw(); save(); };
  r.readAsDataURL(f);
}
function bgFit(v: '' | 'slice' | 'meet'): void {
  if (!v) { snap(); S.bi = null; }
  else if (S.bi) { snap(); S.bi.fit = v; }
  else return;
  draw(); save();
}
/** Leva os itens (os selecionados, ou todos) para dentro da área segura; ignora ocultos e bloqueados. */
function fitToMargins(): void {
  const ids = SL().length ? SL() : S.els.map((e) => e.id);
  const units = groupUnits(S.els, ids).filter((u) => !u.some((e) => e.lock || e.hide));
  if (!units.length) { toast('Nada para ajustar'); return; }
  snap();
  const big = fitUnits(units, safeArea(S));
  props(); draw(); save();
  toast(big ? `${big} item(ns) maior(es) que a área segura` : 'Itens ajustados às margens');
}
function resetCrop(): void {
  const e = get(sel);
  if (!e || e.t !== 'image') return;
  snap();
  e.cl = e.ct = e.cr = e.cb = 0;
  props(); draw(); save();
}
function clearGuides(): void {
  if (!(S.gd || []).length) return;
  snap(); S.gd = []; draw(); save();
}

// ---------------------------------------------------------------- texto em curvas
/** Troca o texto selecionado por um caminho vetorial com a mesma aparência (não depende mais da fonte). */
async function textToCurves(): Promise<void> {
  const e = get(sel);
  if (!e || e.t !== 'text') { toast('Selecione um texto'); return; }
  const key = fontKey(e.ff, e.fw);
  if (!key) { toast('Fonte indisponível para conversão'); return; }
  toast('Convertendo em curvas…');
  try {
    const font = await loadFont(key.id, key.weight);
    const lines = textLines(e, () => (s) => lineWidth(font, s, e.fs, e.ls)); // a mesma quebra de linhas da tela
    const base = outlineText(font, lines, e.x, e.y, e.w, {
      fs: e.fs, ls: e.ls, lh: e.lh, al: e.al, italic: e.fst === 'italic', underline: e.td === 'underline',
    });
    const cx = e.x + e.w / 2;
    const cy = e.y + (lines.length * e.fs * e.lh) / 2;
    const spin = (c: Cmd[]): Cmd[] => (e.r ? rotate(c, e.r, cx, cy) : c); // a rotação passa para os pontos
    const make = (cmds: Cmd[], name: string, fill: string, line: string, op: number, id: string): BookmarkElement | null => {
      const b = bounds(cmds);
      if (!b || b.x1 <= b.x0 || b.y1 <= b.y0) return null;
      const x = +b.x0.toFixed(3), y = +b.y0.toFixed(3);
      const w = +(b.x1 - x).toFixed(3), h = +(b.y1 - y).toFixed(3);
      const p: BookmarkElement = {
        ...mk('path', {name, x, y, w, h, pw: w, ph: h, d: toD(cmds, x, y), fill, stroke: line, sw: e.sw, op, hide: e.hide, lock: e.lock}),
        id,
      };
      if (e.g) p.g = e.g;
      return p;
    };
    const main = make(spin(base), `${e.name} (curvas)`, e.fill, e.stroke, e.op, e.id);
    if (!main) { toast('Nada para converter'); return; }
    const shadow = e.shd === 'drop'
      ? make(spin(mapPoints(base, (x, y) => [x + e.shx, y + e.shy])), `${e.name} (sombra)`, e.shc, e.shc, +(e.op * e.sha).toFixed(2), uid())
      : null;
    snap();
    S.els = S.els.flatMap((m) => (m.id === e.id ? (shadow ? [shadow, main] : [main]) : [m]));
    if (shadow && !e.g) setGroup(S.els, [shadow.id, main.id]); // a sombra acompanha o texto
    props(); draw(); save();
    toast('Texto convertido em curvas');
  } catch (err) {
    toast(err instanceof Error && err.message.includes('glyf') ? 'Esta fonte não pode ser convertida (sem contornos TrueType)' : 'Não foi possível carregar a fonte (conecte-se uma vez)');
  }
}

// ---------------------------------------------------------------- projetos salvos
const projects: Projects = {
  async list() { return (await listProjects()).map(({id, name, t}) => ({id, name, t})); },
  async save(name) {
    try { currentProject = currentProject || newId(); await putProject(currentProject, name.trim() || 'Projeto', S); toast('Projeto salvo'); }
    catch { toast('Erro ao salvar (armazenamento cheio?)'); }
  },
  async open(id) {
    try {
      const p = await getProject(id);
      if (!p) throw new Error('não encontrado');
      const o = clean(p.data);
      if (!o) { toast('Projeto inválido'); return null; }
      snap(); S = o; sel = null; currentProject = id; after(); fit();
      return p.name;
    } catch { toast('Erro ao abrir projeto'); return null; }
  },
  async duplicate(id) {
    try {
      const p = await getProject(id);
      if (!p) throw new Error('não encontrado');
      await putProject(newId(), p.name + ' (cópia)', p.data);
    } catch { toast('Erro ao duplicar'); }
  },
  async remove(id) { try { await deleteProject(id); } catch { toast('Erro ao excluir'); } },
};

// ---------------------------------------------------------------- atalhos de teclado
addEventListener('keydown', (ev) => {
  if (/INPUT|TEXTAREA|SELECT/.test(tg(ev).tagName)) return;
  const k = ev.key.toLowerCase();
  const c = ev.ctrlKey || ev.metaKey;
  const ids = SL();
  const els = ids.map((i) => get(i)).filter((m): m is BookmarkElement => !!m);
  if (c && k === 'z') { ev.preventDefault(); if (ev.shiftKey) redo(); else undo(); }
  else if (c && k === 'y') { ev.preventDefault(); redo(); }
  else if (c && k === 's') { ev.preventDefault(); save(); }
  else if (c && k === 'g') { ev.preventDefault(); snap(); grp(!ev.shiftKey); props(); draw(); save(); }
  else if (c && k === 'c' && ids.length) clip = JSON.parse(JSON.stringify(els)) as BookmarkElement[];
  else if (c && k === 'v' && clip) paste(clip);
  else if (c && k === 'd' && ids.length) { ev.preventDefault(); paste(els); }
  else if (k === 'delete' && ids.length) { snap(); S.els = removeIds(S.els, ids); sel = null; MS = []; props(); draw(); save(); }
});

register({
  setProp, endEdit, act, layerAction,
  pointerDown, pointerMove, pointerUp, dblClick, guideNew, art,
  undo, redo, zoom: zoomOp, newProject, openJson, saveJson, exportSvg, exportDocx: docx, exportPdf: mkpdf,
  add: (kind: AddKind) => add(ADD_DEFAULTS[kind]()),
  addImages, template, setDoc, orient, setView, bgImage, bgFit, clearGuides, fitToMargins, resetCrop, textToCurves, projects,
});

void (async () => {
  S = clean(await loadCurrent()) || blank();
  props();
  fit();
})();
try { void navigator.storage.persist(); } catch { /* ignora */ }
