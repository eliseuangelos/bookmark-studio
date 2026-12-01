import {describe, expect, it} from 'vitest';
import {lineWidth, parseFont, textToCurves} from './glyphs';
import type {TextStyle} from './glyphs';
import {bounds} from './pathdata';

const u16 = (n: number): number[] => [(n >> 8) & 255, n & 255];
const u32 = (n: number): number[] => [...u16(n >>> 16), ...u16(n & 0xffff)];
const zeros = (n: number): number[] => new Array<number>(n).fill(0);

/** Fonte TrueType mínima: .notdef, "A" (quadrado), "B" (curva) e espaço; kerning A→B = -50. */
function buildFont(): Uint8Array {
  const glyph = (pts: [number, number, boolean][]): number[] => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    let px = 0, py = 0;
    const dx: number[] = [], dy: number[] = [];
    for (const [x, y] of pts) { dx.push(...u16((x - px) & 0xffff)); dy.push(...u16((y - py) & 0xffff)); px = x; py = y; }
    const b = [...u16(1), ...u16(Math.min(...xs)), ...u16(Math.min(...ys)), ...u16(Math.max(...xs)), ...u16(Math.max(...ys)),
      ...u16(pts.length - 1), ...u16(0), ...pts.map((p) => (p[2] ? 1 : 0)), ...dx, ...dy];
    return b.length % 2 ? [...b, 0] : b;
  };
  const A = glyph([[100, 0, true], [100, 700, true], [600, 700, true], [600, 0, true]]);
  const B = glyph([[0, 0, true], [300, 600, false], [600, 0, true]]);
  const head = zeros(54); head.splice(18, 2, ...u16(1000));
  const hhea = zeros(36); hhea.splice(34, 2, ...u16(4));
  const post = zeros(32); post.splice(8, 4, ...u16(0xff9c), ...u16(50)); // posição -100, espessura 50
  const seg: [number, number, number][] = [[32, 32, -29], [65, 66, -64], [0xffff, 0xffff, 1]];
  const sub = [...u16(4), ...u16(16 + 8 * seg.length), ...u16(0), ...u16(seg.length * 2), ...u16(0), ...u16(0), ...u16(0),
    ...seg.flatMap((s) => u16(s[1])), ...u16(0), ...seg.flatMap((s) => u16(s[0])), ...seg.flatMap((s) => u16(s[2] & 0xffff)), ...seg.flatMap(() => u16(0))];
  const tables: [string, number[]][] = [
    ['cmap', [...u16(0), ...u16(1), ...u16(3), ...u16(1), ...u32(12), ...sub]],
    ['glyf', [...A, ...B]],
    ['head', head],
    ['hhea', hhea],
    ['hmtx', [500, 700, 650, 300].flatMap((a) => [...u16(a), ...u16(0)])],
    ['kern', [...u16(0), ...u16(1), ...u16(0), ...u16(20), ...u16(1), ...u16(1), ...u16(0), ...u16(0), ...u16(0), ...u16(1), ...u16(2), ...u16((-50) & 0xffff)]],
    ['loca', [0, 0, A.length / 2, (A.length + B.length) / 2, (A.length + B.length) / 2].flatMap(u16)],
    ['maxp', [...u32(0x00005000), ...u16(4)]],
    ['post', post],
  ];
  let off = 12 + 16 * tables.length;
  const dir = [...u32(0x00010000), ...u16(tables.length), ...u16(0), ...u16(0), ...u16(0)];
  const body: number[] = [];
  for (const [t, d] of tables) {
    const pad = (4 - (d.length % 4)) % 4;
    dir.push(...[...t].map((c) => c.charCodeAt(0)), ...u32(0), ...u32(off), ...u32(d.length));
    body.push(...d, ...zeros(pad));
    off += d.length + pad;
  }
  return Uint8Array.from([...dir, ...body]);
}

const font = parseFont(buildFont());
const base: TextStyle = {fs: 10, ls: 0, lh: 1.2, al: 'start', italic: false, underline: false};
const box = (text: string, st: Partial<TextStyle> = {}, w = 40) => bounds(textToCurves(font, text, 0, 0, w, {...base, ...st}));

describe('parseFont', () => {
  it('lê métricas, cmap e contornos', () => {
    expect(font.unitsPerEm).toBe(1000);
    expect(font.glyphIndex(65)).toBe(1);
    expect(font.glyphIndex(66)).toBe(2);
    expect(font.glyphIndex(90)).toBe(0);
    expect(font.advance(1)).toBe(700);
    expect(font.outline(1)).toEqual([['M', 100, 0], ['L', 100, 700], ['L', 600, 700], ['L', 600, 0], ['Z']]);
    expect(font.outline(2)).toEqual([['M', 0, 0], ['Q', 300, 600, 600, 0], ['Z']]);
    expect(font.outline(3)).toEqual([]);
  });
  it('lê o kerning da tabela kern', () => {
    expect(font.kern(1, 2)).toBe(-50);
    expect(font.kern(2, 1)).toBe(0);
  });
  it('rejeita arquivos que não são TrueType', () => {
    expect(() => parseFont(new Uint8Array(32))).toThrow();
  });
});

describe('textToCurves', () => {
  it('posiciona o glifo pela linha de base (y + 0,95·tamanho)', () => {
    const b = box('A');
    expect([b?.x0, b?.x1]).toEqual([1, 6]);
    expect(b?.y0).toBeCloseTo(2.5);
    expect(b?.y1).toBeCloseTo(9.5);
  });
  it('alinha ao centro e à direita pela largura da caixa', () => {
    expect(box('A', {al: 'middle'})?.x0).toBeCloseTo(17.5);
    expect(box('A', {al: 'end'})?.x0).toBeCloseTo(34);
  });
  it('soma o espaçamento entre letras e o kerning', () => {
    expect(box('AA', {ls: 1})?.x1).toBeCloseTo(14);
    expect(box('AB')?.x1).toBeCloseTo(12.5);
  });
  it('usa a largura do espaço e ignora glifos ausentes', () => {
    expect(box('A A')?.x1).toBeCloseTo(16);
    expect(box('Z')).toBeNull();
  });
  it('inclina o itálico e sublinha', () => {
    const it = box('A', {italic: true});
    expect(it?.x0).toBeCloseTo(1);
    expect(it?.x1).toBeCloseTo(7.75);
    expect(box('A', {underline: true})?.y1).toBeCloseTo(11);
  });
  it('desce uma linha pela altura de linha', () => {
    expect(box('A\nA')?.y1).toBeCloseTo(21.5);
  });
});

describe('lineWidth e linhas já quebradas', () => {
  it('soma avanços, kerning e espaçamento', () => {
    expect(lineWidth(font, 'AB', 10, 0)).toBeCloseTo(13);
    expect(lineWidth(font, 'A', 10, 1)).toBeCloseTo(8);
  });
  it('aceita linhas já quebradas', () => {
    expect(bounds(textToCurves(font, ['A', 'A'], 0, 0, 40, base))?.y1).toBeCloseTo(21.5);
  });
});
