import {describe, expect, it} from 'vitest';
import {mk} from '../lib/model';
import type {BookmarkElement} from '../types/project';
import {alignUnits, bbox, fitUnits, outsideSafe, safeArea, snapOffset} from './geometry';

const box = (x: number, y: number, w: number, h: number): BookmarkElement => mk('rect', {x, y, w, h});
const page = {w: 50, h: 150};

describe('bbox', () => {
  it('envolve todos os elementos', () => {
    expect(bbox([box(5, 10, 10, 10), box(20, 30, 5, 5)])).toEqual({x0: 5, y0: 10, x1: 25, y1: 35});
  });
});

describe('alignUnits', () => {
  it('alinha um elemento à esquerda da página', () => {
    const a = box(12, 20, 10, 10);
    alignUnits('l', [[a]], page);
    expect(a.x).toBe(0);
  });
  it('centraliza um elemento na página', () => {
    const a = box(0, 0, 10, 20);
    alignUnits('cc', [[a]], page);
    expect([a.x, a.y]).toEqual([20, 65]);
  });
  it('alinha vários itens à borda direita do conjunto', () => {
    const a = box(0, 0, 10, 10);
    const b = box(20, 0, 20, 10);
    alignUnits('r', [[a], [b]], page);
    expect(a.x + a.w).toBe(40);
    expect(b.x + b.w).toBe(40);
  });
  it('move um grupo como um bloco', () => {
    const g1 = box(0, 0, 10, 10);
    const g2 = box(10, 0, 10, 10);
    alignUnits('r', [[g1, g2]], page);
    expect([g1.x, g2.x]).toEqual([30, 40]);
  });
  it('distribui com espaços iguais', () => {
    const a = box(0, 0, 10, 10);
    const b = box(12, 0, 10, 10);
    const c = box(40, 0, 10, 10);
    expect(alignUnits('dh', [[a], [b], [c]], page)).toBeNull();
    expect([a.x, b.x, c.x]).toEqual([0, 20, 40]);
  });
  it('exige 3 itens para distribuir', () => {
    expect(alignUnits('dh', [[box(0, 0, 5, 5)], [box(10, 0, 5, 5)]], page)).toMatch(/3 ou mais/);
  });
});

describe('snapOffset', () => {
  const doc = {w: 50, h: 150, m: {l: 5, r: 5, t: 5, b: 5}};
  it('encaixa o centro no centro da página', () => {
    const r = snapOffset({x: 19.5, y: 40, w: 10, h: 10}, doc, [], null);
    expect(r.dx).toBeCloseTo(0.5);
    expect(r.dy).toBe(0);
  });
  it('encaixa em guias', () => {
    expect(snapOffset({x: 10.4, y: 0, w: 5, h: 5}, doc, [{a: 'v', p: 10}], null).dx).toBeCloseTo(-0.4);
  });
  it('encaixa na grade quando informada', () => {
    const r = snapOffset({x: 7.9, y: 12.2, w: 3, h: 3}, doc, [], 5);
    expect(r.dx).toBeCloseTo(2.1);
    expect(r.dy).toBeCloseTo(-2.2);
  });
});

describe('margens independentes', () => {
  const doc = {w: 50, h: 150, m: {l: 3, r: 10, t: 4, b: 20}};
  it('calcula a área segura', () => {
    expect(safeArea(doc)).toEqual({x0: 3, y0: 4, x1: 40, y1: 130});
  });
  it('encaixa cada borda na sua própria margem', () => {
    expect(snapOffset({x: 30.5, y: 60, w: 9, h: 10}, doc, [], null).dx).toBeCloseTo(0.5);
    expect(snapOffset({x: 20, y: 119.4, w: 5, h: 10}, doc, [], null).dy).toBeCloseTo(0.6);
    expect(snapOffset({x: 3.4, y: 60, w: 5, h: 5}, doc, [], null).dx).toBeCloseTo(-0.4);
  });
  it('avisa só fora da área segura e nunca sem margens', () => {
    expect(outsideSafe({x: 5, y: 10, w: 10, h: 10}, doc)).toBe(false);
    expect(outsideSafe({x: 35, y: 10, w: 10, h: 10}, doc)).toBe(true);
    expect(outsideSafe({x: 0, y: 0, w: 50, h: 150}, {w: 50, h: 150, m: {l: 0, r: 0, t: 0, b: 0}})).toBe(false);
  });
  it('ajusta unidades para dentro da área segura', () => {
    const a = box(0, 0, 10, 10);
    const b = box(38, 125, 10, 10);
    const c = box(10, 10, 100, 10);
    const big = fitUnits([[a], [b], [c]], safeArea(doc));
    expect([a.x, a.y]).toEqual([3, 4]);
    expect([b.x + b.w, b.y + b.h]).toEqual([40, 130]);
    expect(c.x).toBe(3);
    expect(big).toBe(1);
  });
});

describe('guias inteligentes', () => {
  const doc = {w: 50, h: 150, m: {l: 0, r: 0, t: 0, b: 0}};
  const outro = {x: 20, y: 60, w: 10, h: 10};
  it('alinha com bordas e centros de outros elementos e informa a linha', () => {
    const r = snapOffset({x: 20.6, y: 100, w: 20, h: 8}, doc, [], null, [outro]);
    expect(r.dx).toBeCloseTo(-0.6);
    expect(r.lines).toEqual([{a: 'v', p: 20}]);
  });
  it('escolhe o alinhamento mais próximo', () => {
    expect(snapOffset({x: 24.7, y: 100, w: 1, h: 8}, doc, [], null).dx).toBeCloseTo(-0.2);
  });
  it('alinha na horizontal com a base de outro elemento', () => {
    const r = snapOffset({x: 10, y: 70.5, w: 4, h: 20}, doc, [], null, [outro]);
    expect(r.dy).toBeCloseTo(-0.5);
    expect(r.lines).toEqual([{a: 'h', p: 70}]);
  });
  it('a grade não gera linha', () => {
    expect(snapOffset({x: 7.9, y: 12.2, w: 3, h: 3}, doc, [], 5).lines).toEqual([]);
  });
});
