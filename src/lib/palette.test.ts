import {describe, expect, it} from 'vitest';
import {blank, mk} from './model';
import {PRESET_COLORS, projectColors} from './palette';

describe('paleta', () => {
  it('traz as cores institucionais', () => {
    expect(PRESET_COLORS).toContain('#1D4263');
    expect(PRESET_COLORS).toContain('#2563EB');
    expect(PRESET_COLORS).toContain('#0B7E82');
  });
  it('lista as cores do projeto da mais usada para a menos usada, sem repetir', () => {
    const S = {...blank(), bg: '#FFFFFF', els: [
      mk('rect', {fill: '#AA0000'}), mk('rect', {fill: '#aa0000'}), mk('rect', {fill: '#00AA00'}),
      mk('text', {fill: '#00AA00', shd: 'drop', shc: '#123456'}),
      mk('image'),
    ]};
    const c = projectColors(S);
    expect(c[0]).toBe('#aa0000');
    expect(c).toContain('#123456');
    expect(c).toContain('#ffffff');
    expect(new Set(c).size).toBe(c.length);
  });
});
