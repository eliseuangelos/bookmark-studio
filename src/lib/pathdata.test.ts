import {describe, expect, it} from 'vitest';
import {bounds, rotate, toD} from './pathdata';
import type {Cmd} from './pathdata';

describe('pathdata', () => {
  it('calcula a caixa exata de uma curva quadrática', () => {
    const c: Cmd[] = [['M', 0, 0], ['Q', 5, 10, 10, 0], ['Z']];
    const b = bounds(c);
    expect([b?.x0, b?.y0, b?.x1]).toEqual([0, 0, 10]);
    expect(b?.y1).toBeCloseTo(5);
  });
  it('retorna null para um caminho vazio', () => {
    expect(bounds([])).toBeNull();
  });
  it('gira em torno de um ponto', () => {
    const r = rotate([['M', 10, 0], ['L', 10, 5], ['Z']], 90, 0, 0);
    expect(r[0][1]).toBeCloseTo(0);
    expect(r[0][2]).toBeCloseTo(10);
  });
  it('escreve o texto do caminho com a origem deslocada e 3 casas', () => {
    expect(toD([['M', 1, 2], ['L', 3.14159, 4], ['Q', 2, 3, 1, 2], ['Z']], 1, 2)).toBe('M0 0 L2.142 2 Q1 1 0 0 Z');
  });
});
