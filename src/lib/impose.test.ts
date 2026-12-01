import {describe, expect, it} from 'vitest';
import {describe as describePlan, plan, sheets} from './impose';
import {blank} from './model';

const S = {...blank(), w: 50, h: 150};
const opts = {m: 10, g: 4, b: 0, q: 0, cm: true, cut: false};

describe('plan', () => {
  it('aproveita melhor a A4 girando o marca-páginas 90°', () => {
    const p = plan(opts, S);
    expect([p.n, p.c, p.r, p.rot, p.W, p.H]).toEqual([5, 1, 5, 1, 210, 297]);
  });
  it('considera a sangria', () => {
    expect(plan({...opts, b: 2}, S).n).toBe(4);
  });
  it('retorna 0 quando não cabe', () => {
    expect(plan(opts, {...S, w: 300}).n).toBe(0);
  });
});

describe('sheets', () => {
  const art = () => '<rect/>';
  it('calcula o número de folhas pela quantidade', () => {
    expect(sheets({...opts, q: 7}, S, art).out).toHaveLength(2);
    expect(sheets(opts, S, art).out).toHaveLength(1);
  });
  it('desenha marcas de corte só quando pedido', () => {
    expect(sheets(opts, S, art).out[0]).toContain('<path');
    expect(sheets({...opts, cm: false}, S, art).out[0]).not.toContain('<path');
  });
  it('descreve o resultado', () => {
    const r = sheets(opts, S, art);
    expect(describePlan(r.p, r.out.length)).toContain('5 por folha');
    expect(describePlan(plan(opts, {...S, w: 300}), 0)).toContain('não cabe');
  });
});

describe('contorno de corte', () => {
  const art = () => '';
  it('desenha uma linha fina em cada marca-páginas só quando pedido', () => {
    expect(sheets(opts, S, art).out[0]).not.toContain('#ff00ff');
    const s = sheets({...opts, cut: true}, S, art).out[0];
    expect(s.match(/stroke="#ff00ff"/g)).toHaveLength(5);
  });
  it('acompanha o giro de 90° (largura e altura trocadas)', () => {
    expect(sheets({...opts, cut: true}, S, art).out[0]).toContain('width="150" height="50"');
  });
});
