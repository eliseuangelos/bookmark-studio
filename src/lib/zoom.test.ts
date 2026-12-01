import {describe, expect, it} from 'vitest';
import {fitZoom} from './zoom';

describe('fitZoom', () => {
  const doc = {w: 50, h: 150};
  it('ajusta à tela inteira pelo lado mais restrito', () => {
    expect(fitZoom({w: 548, h: 648}, doc, 'screen')).toBeCloseTo(4); // altura: (648-48)/150
  });
  it('ajusta à largura sem olhar a altura', () => {
    expect(fitZoom({w: 548, h: 200}, doc, 'width')).toBeCloseTo(10);
  });
  it('nunca passa do zoom mínimo', () => {
    expect(fitZoom({w: 50, h: 50}, doc, 'screen')).toBe(0.5);
  });
});
