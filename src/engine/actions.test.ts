import {describe, expect, it} from 'vitest';
import {mk} from '../lib/model';
import {cloneForPaste, duplicateOne, moveLayer, removeIds, setElementProp, setGroup, toggleFlag, ungroup} from './actions';

describe('camadas', () => {
  it('reordena respeitando os limites', () => {
    const [a, b, c] = [mk('rect'), mk('rect'), mk('rect')];
    const els = [a, b, c];
    expect(moveLayer(els, b.id, 'up')).toBe(true);
    expect(els.map((e) => e.id)).toEqual([a.id, c.id, b.id]);
    expect(moveLayer(els, b.id, 'up')).toBe(false);
    expect(moveLayer(els, a.id, 'down')).toBe(false);
    expect(moveLayer(els, 'x', 'up')).toBe(false);
  });
  it('alterna ocultar e bloquear', () => {
    const e = mk('rect');
    toggleFlag(e, 'hide');
    expect(e.hide).toBe(1);
    toggleFlag(e, 'hide');
    expect(e.hide).toBe(0);
  });
  it('remove por id sem alterar a lista original', () => {
    const [a, b] = [mk('rect'), mk('rect')];
    const els = [a, b];
    expect(removeIds(els, [a.id])).toEqual([b]);
    expect(els).toHaveLength(2);
  });
});

describe('cópias', () => {
  it('duplica deslocado e fora do grupo', () => {
    const e = mk('rect', {x: 5, y: 5, name: 'Caixa'});
    e.g = 'g1';
    const c = duplicateOne(e);
    expect([c.x, c.y, c.name]).toEqual([8, 8, 'Caixa cópia']);
    expect(c.g).toBeUndefined();
    expect(c.id).not.toBe(e.id);
  });
  it('cola mantendo cada grupo como um novo grupo', () => {
    const a = mk('rect');
    const b = mk('rect');
    const c = mk('rect');
    a.g = 'g1';
    b.g = 'g1';
    const [na, nb, nc] = cloneForPaste([a, b, c]);
    expect(na.g).toBe(nb.g);
    expect(na.g).not.toBe('g1');
    expect(nc.g).toBeUndefined();
    expect(new Set([na.id, nb.id, nc.id, a.id]).size).toBe(4);
    expect(na.x).toBe(a.x + 3);
  });
});

describe('grupos e propriedades', () => {
  it('agrupa e desagrupa', () => {
    const [a, b, c] = [mk('rect'), mk('rect'), mk('rect')];
    const g = setGroup([a, b, c], [a.id, b.id]);
    expect([a.g, b.g, c.g]).toEqual([g, g, undefined]);
    ungroup([a, b, c], [a.id, b.id]);
    expect(a.g).toBeUndefined();
  });
  it('define propriedades (peso da fonte é numérico)', () => {
    const e = mk('text');
    setElementProp(e, 'fw', '700');
    setElementProp(e, 'name', 'Título');
    expect(e.fw).toBe(700);
    expect(e.name).toBe('Título');
  });
});

describe('propriedades numéricas', () => {
  it('a quebra de linhas é numérica', () => {
    const e = mk('text');
    setElementProp(e, 'wrap', '0');
    expect(e.wrap).toBe(0);
  });
});

describe('recorte de imagem', () => {
  it('limita o recorte e nunca consome a imagem toda', () => {
    const e = mk('image');
    setElementProp(e, 'cl', 0.4);
    setElementProp(e, 'cr', 0.9);
    expect(e.cr).toBeCloseTo(0.55);
    setElementProp(e, 'ct', -1);
    expect(e.ct).toBe(0);
  });
});
