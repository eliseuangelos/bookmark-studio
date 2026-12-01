import {E} from '../lib/dom';
import {F} from '../lib/fonts';
import type {BookmarkElement, Project} from '../types/project';
import {imagePlacement} from '../lib/imagecrop';
import {fallbackMeasurer, wrapText} from '../lib/wrap';
import type {Measurer} from '../lib/wrap';
import {bbox, hasMargins, safeArea} from './geometry';
import type {SnapLine} from './geometry';

const stroke = (e: BookmarkElement, color = e.stroke): string => (e.sw > 0 ? ` stroke="${color}" stroke-width="${e.sw}"` : '');
const hitRect = (x: number, y: number, w: number, h: number): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" fill-opacity="0"/>`;

/** Linhas do texto: quebras manuais (\n) e, com `wrap`, quebra automática pela largura da caixa. */
export const textLines = (e: BookmarkElement, measurer: Measurer = fallbackMeasurer): string[] =>
  wrapText(String(e.text), e.wrap ? e.w : null, measurer(e));
/** A altura de um texto vem do número de linhas. */
export const textHeight = (e: BookmarkElement, measurer?: Measurer): number => +(textLines(e, measurer).length * e.fs * e.lh).toFixed(2);
const heightOf = (e: BookmarkElement): number => e.h;

/** Grava em cada texto a altura calculada (usada por seleção e alinhamento). */
export function syncTextHeights(S: Project, measurer?: Measurer): void {
  for (const e of S.els) if (e.t === 'text') e.h = textHeight(e, measurer);
}

/**
 * SVG de um elemento. `ui` acrescenta áreas de clique (textos e linhas);
 * `pdf` usa recortes (clipPath) e xlink:href, que o svg2pdf entende melhor.
 */
export function node(e: BookmarkElement, ui = false, pdf = false, measurer?: Measurer): string {
  if (e.hide) return '';
  const lines = e.t === 'text' ? textLines(e, measurer) : [];
  const h = e.t === 'text' ? +(lines.length * e.fs * e.lh).toFixed(2) : e.h;
  const place = e.t === 'image' ? imagePlacement(e) : null;
  const cx = e.x + e.w / 2;
  const cy = e.y + h / 2;
  let b: string;
  if (e.t === 'text') {
    const x = e.al === 'middle' ? e.x + e.w / 2 : e.al === 'end' ? e.x + e.w : e.x;
    const run = (ox: number, oy: number, fill: string, line: string, opacity: number): string =>
      `<text font-size="${e.fs}" font-family="${E(F[e.ff] || F.Inter)}" font-weight="${e.fw}" fill="${fill}" text-anchor="${e.al}" font-style="${e.fst}" text-decoration="${e.td}" letter-spacing="${e.ls}"${opacity < 1 ? ` opacity="${opacity}"` : ''}${stroke(e, line)}>` +
      lines.map((l, i) => `<tspan x="${x + ox}" y="${e.y + e.fs * (e.lh * i + 0.95) + oy}">${E(l) || ' '}</tspan>`).join('') +
      '</text>';
    b = (ui ? hitRect(e.x, e.y, e.w, h) : '') + (e.shd === 'drop' ? run(e.shx, e.shy, e.shc, e.shc, e.sha) : '') + run(0, 0, e.fill, e.stroke, 1);
  } else if (e.t === 'rect') {
    b = `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.rx}" fill="${e.fill}"${stroke(e)}/>`;
  } else if (e.t === 'ellipse') {
    b = `<ellipse cx="${cx}" cy="${cy}" rx="${e.w / 2}" ry="${e.h / 2}" fill="${e.fill}"${stroke(e)}/>`;
  } else if (e.t === 'line' || e.t === 'arrow') {
    const y = e.y + e.h / 2;
    const x2 = e.x + e.w;
    const t = Math.max(0.3, e.sw || 1);
    const hd = t * 4;
    b =
      (ui ? hitRect(e.x, e.y, e.w, e.h) : '') +
      `<path d="M${e.x} ${y}H${e.t === 'arrow' ? x2 - hd * 0.8 : x2}" stroke="${e.fill}" stroke-width="${t}" stroke-linecap="round" fill="none"/>` +
      (e.t === 'arrow' ? `<path d="M${x2} ${y}L${x2 - hd} ${y - hd / 2}V${y + hd / 2}Z" fill="${e.fill}"/>` : '');
  } else if (e.t === 'star') {
    const pts = Array.from({length: 10}, (_, i) => {
      const a = ((-90 + i * 36) * Math.PI) / 180;
      const k = i % 2 ? 0.4 : 1;
      return (cx + (Math.cos(a) * k * e.w) / 2).toFixed(2) + ',' + (cy + (Math.sin(a) * k * e.h) / 2).toFixed(2);
    }).join(' ');
    b = `<polygon points="${pts}" fill="${e.fill}"${stroke(e)}/>`;
  } else if (e.t === 'path') {
    b = `<path d="${e.d}" transform="translate(${e.x} ${e.y}) scale(${e.w / e.pw} ${e.h / e.ph})" fill="${e.fill}"${stroke(e)}/>`;
  } else if (place) {
    b = `<clipPath id="k${e.id}"><rect x="${place.clip.x}" y="${place.clip.y}" width="${place.clip.w}" height="${place.clip.h}"/></clipPath><image clip-path="url(#k${e.id})" href="${e.href}"${pdf ? ` xlink:href="${e.href}"` : ''} x="${place.x}" y="${place.y}" width="${place.w}" height="${place.h}" preserveAspectRatio="none"/>`;
  } else if (pdf) {
    b = `<clipPath id="k${e.id}"><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}"/></clipPath><image clip-path="url(#k${e.id})" href="${e.href}" xlink:href="${e.href}" x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="${e.pos} ${e.fit === 'contain' ? 'meet' : 'slice'}"/>`;
  } else {
    b = `<svg x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}"><image href="${e.href}" width="100%" height="100%" preserveAspectRatio="${e.pos} ${e.fit === 'contain' ? 'meet' : 'slice'}"/></svg>`;
  }
  return `<g data-id="${e.id}" opacity="${e.op}" transform="rotate(${e.r} ${cx} ${cy})">${b}</g>`;
}

/** Imagem de fundo (ocupa a página mais a sangria `b`). */
export const bgi = (S: Project, b: number, pdf: boolean): string =>
  S.bi
    ? `<image href="${S.bi.href}"${pdf ? ` xlink:href="${S.bi.href}"` : ''} x="${-b}" y="${-b}" width="${S.w + 2 * b}" height="${S.h + 2 * b}" preserveAspectRatio="xMidYMid ${S.bi.fit}"/>`
    : '';

/** Arte completa: fundo, imagem de fundo e elementos (sem auxiliares). */
export const art = (S: Project, b = 0, ui = false, pdf = false, measurer?: Measurer): string =>
  `<rect x="${-b}" y="${-b}" width="${S.w + 2 * b}" height="${S.h + 2 * b}" fill="${S.bg}"/>` +
  bgi(S, b, pdf) +
  S.els.map((e) => node(e, ui, pdf, measurer)).join('');

export interface OverlayOptions {
  selected: BookmarkElement[]; // todos os selecionados (inclui membros de grupos)
  primary?: BookmarkElement; // elemento principal
  grid: boolean;
  margins: boolean;
  hideHelpers: boolean;
  smart?: SnapLine[]; // guias inteligentes (durante o arraste)
}

/** Auxiliares do editor (nunca exportados): grade, margens, seleção e guias. */
export function overlay(S: Project, o: OverlayOptions): string {
  let s = '';
  if (o.grid && !o.hideHelpers) {
    const g = Math.max(1, S.gs || 5);
    let q = '';
    for (let x = g; x < S.w; x += g) q += `M${x} 0V${S.h}`;
    for (let y = g; y < S.h; y += g) q += `M0 ${y}H${S.w}`;
    s += `<path d="${q}" fill="none" stroke="#7A8794" stroke-opacity=".5" stroke-width=".5" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  }
  const a = safeArea(S);
  if (o.margins && hasMargins(S.m) && !o.hideHelpers && a.x1 > a.x0 && a.y1 > a.y0) {
    s += `<rect x="${a.x0}" y="${a.y0}" width="${a.x1 - a.x0}" height="${a.y1 - a.y0}" fill="none" stroke="#0B7E82" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  }
  const e = o.primary;
  if (e && !e.hide && o.selected.length < 2) {
    const h = heightOf(e);
    s += `<g transform="rotate(${e.r} ${e.x + e.w / 2} ${e.y + h / 2})"><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${h}" fill="none" stroke="#2563EB" stroke-width="1.5" vector-effect="non-scaling-stroke" pointer-events="none"/><rect data-h="1" x="${e.x + e.w - 1.5}" y="${e.y + h - 1.5}" width="3" height="3" fill="#2563EB" style="cursor:nwse-resize"/></g>`;
  }
  const es = o.selected.filter((x) => !x.hide);
  if (es.length > 1) {
    const b = bbox(es);
    s += es
      .map((x) => `<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${heightOf(x)}" transform="rotate(${x.r} ${x.x + x.w / 2} ${x.y + heightOf(x) / 2})" fill="none" stroke="#2563EB" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke" pointer-events="none"/>`)
      .join('');
    s += `<rect x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}" fill="none" stroke="#2563EB" stroke-width="1.5" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  }
  if (!o.hideHelpers) {
    s += (S.gd || [])
      .map((g, i) => {
        const h = g.a === 'h';
        const c = h ? `x1="0" x2="${S.w}" y1="${g.p}" y2="${g.p}"` : `x1="${g.p}" x2="${g.p}" y1="0" y2="${S.h}"`;
        return `<line ${c} stroke="#0EA5E9" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/><line ${c} data-gd="${i}" stroke="transparent" stroke-width="10" vector-effect="non-scaling-stroke" style="cursor:${h ? 'ns' : 'ew'}-resize"/>`;
      })
      .join('');
  }
  if (!o.hideHelpers && o.smart?.length) {
    s += o.smart
      .map((l) =>
        l.a === 'v'
          ? `<line x1="${l.p}" y1="0" x2="${l.p}" y2="${S.h}" stroke="#F43F5E" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`
          : `<line x1="0" y1="${l.p}" x2="${S.w}" y2="${l.p}" stroke="#F43F5E" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`
      )
      .join('');
  }
  return s;
}
