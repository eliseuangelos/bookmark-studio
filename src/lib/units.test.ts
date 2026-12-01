import {describe, expect, it} from 'vitest';
import {fromUnit, toUnit} from './units';

describe('unidades', () => {
  it('converte mm para cm e polegadas', () => {
    expect(toUnit(50, 'cm')).toBe(5);
    expect(toUnit(25.4, 'pol')).toBe(1);
    expect(toUnit(150, 'mm')).toBe(150);
  });
  it('converte de volta para mm', () => {
    expect(fromUnit(5, 'cm')).toBe(50);
    expect(fromUnit(2, 'pol')).toBeCloseTo(50.8);
  });
});
