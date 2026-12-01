import {describe, expect, it} from 'vitest';
import {clean} from './model';
import {ADD_DEFAULTS, TPL} from './templates';
import type {AddKind} from './templates';

describe('modelos', () => {
  it('existem os 9 modelos do escopo', () => {
    expect(Object.keys(TPL)).toHaveLength(9);
  });
  for (const [nome, fazer] of Object.entries(TPL)) {
    it(`"${nome}" é um projeto válido e editável`, () => {
      const p = fazer();
      expect(p.els.length > 0).toBe(true);
      const limpo = clean(JSON.parse(JSON.stringify(p)));
      expect(limpo?.els).toHaveLength(p.els.length);
      expect(limpo?.w).toBe(50);
    });
  }
});

describe('botões de adicionar', () => {
  it('criam o tipo certo de elemento', () => {
    for (const k of ['text', 'rect', 'ellipse', 'line', 'arrow', 'star'] as AddKind[]) {
      expect(ADD_DEFAULTS[k]().t).toBe(k);
    }
  });
});
