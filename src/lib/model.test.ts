import {describe, expect, it} from 'vitest';
import {blank, clean, mk} from './model';

describe('mk', () => {
  it('cria elementos com valores padrão e ids únicos', () => {
    const a = mk('text');
    expect(a.fs).toBe(6);
    expect(a.id).not.toBe(mk('text').id);
  });
});

describe('clean', () => {
  it('rejeita dados inválidos', () => {
    expect(clean(null)).toBeNull();
    expect(clean({w: 0, h: 10, els: []})).toBeNull();
    expect(clean({w: 10, h: 10, els: 'x'})).toBeNull();
  });
  it('aceita um projeto em branco', () => {
    const p = clean(blank());
    expect(p?.w).toBe(50);
    expect(p?.els).toHaveLength(0);
  });
  it('sanitiza cores, fontes e imagens remotas', () => {
    const p = clean({
      w: 50, h: 150, bg: 'red',
      els: [{t: 'rect', fill: 'javascript:1', x: 3}, {t: 'image', href: 'https://x.example/a.png'}, {t: 'text', ff: 'Nao existe'}],
    });
    expect(p?.bg).toBe('#FFFFFF');
    expect(p?.els).toHaveLength(2);
    expect(p?.els[0].fill).toBe('#1D4263');
    expect(p?.els[0].x).toBe(3);
    expect(p?.els[1].ff).toBe('Inter');
  });
  it('preserva grupos válidos e descarta ids inseguros', () => {
    const p = clean({w: 50, h: 150, els: [{t: 'rect', g: 'gabc12'}, {t: 'rect', g: '"><script>'}]});
    expect(p?.els[0].g).toBe('gabc12');
    expect(p?.els[1].g).toBeUndefined();
  });
  it('migra fontes legadas', () => {
    expect(clean({w: 50, h: 150, els: [{t: 'text', ff: 'Serif'}]})?.els[0].ff).toBe('Lora');
  });
  it('filtra guias inválidas e aceita imagem em data URI', () => {
    const p = clean({
      w: 50, h: 150,
      gd: [{a: 'h', p: 10}, {a: 'x', p: 3}, {a: 'v', p: 'abc'}],
      els: [{t: 'image', href: 'data:image/png;base64,AAAA'}],
    });
    expect(p?.gd).toEqual([{a: 'h', p: 10}]);
    expect(p?.els).toHaveLength(1);
  });
});

describe('clean (caminhos)', () => {
  it('mantém caminhos válidos e descarta dados perigosos', () => {
    const p = clean({
      w: 50, h: 150,
      els: [{t: 'path', d: 'M0 0 L1 1 Q2 2 3 3 Z', pw: 5, ph: 6}, {t: 'path', d: 'M0 0<script>alert(1)</script>', pw: 0, ph: -3}],
    });
    expect(p?.els[0].d).toBe('M0 0 L1 1 Q2 2 3 3 Z');
    expect([p?.els[0].pw, p?.els[0].ph]).toEqual([5, 6]);
    expect(p?.els[1].d).toBe('');
    expect([p?.els[1].pw, p?.els[1].ph]).toEqual([1, 1]);
  });
});

describe('clean (margens)', () => {
  it('migra a margem única antiga para os quatro lados', () => {
    expect(clean({w: 50, h: 150, m: 7, els: []})?.m).toEqual({l: 7, r: 7, t: 7, b: 7});
  });
  it('aceita margens independentes e corrige valores inválidos', () => {
    expect(clean({w: 50, h: 150, m: {l: 2, r: '4', t: -1, b: 'x'}, els: []})?.m).toEqual({l: 2, r: 4, t: 0, b: 0});
  });
  it('sem margem informada, não há margens', () => {
    expect(clean({w: 50, h: 150, els: []})?.m).toEqual({l: 0, r: 0, t: 0, b: 0});
  });
});

describe('clean (quebra e sombra)', () => {
  it('projetos antigos (sem "wrap") continuam sem quebra automática', () => {
    expect(clean({w: 50, h: 150, els: [{t: 'text'}]})?.els[0].wrap).toBe(0);
    expect(clean({w: 50, h: 150, els: [{t: 'text', wrap: 1}]})?.els[0].wrap).toBe(1);
  });
  it('novos textos quebram por padrão', () => {
    expect(mk('text').wrap).toBe(1);
  });
  it('sanitiza a sombra', () => {
    const e = clean({w: 50, h: 150, els: [{t: 'text', wrap: 1, shd: 'blur', shc: 'red', sha: 7, shx: 2}]})?.els[0];
    expect([e?.shd, e?.shc, e?.sha, e?.shx]).toEqual(['none', '#000000', 1, 2]);
  });
});

describe('clean (recorte de imagem)', () => {
  it('corrige recortes inválidos', () => {
    const e = clean({w: 50, h: 150, els: [{t: 'image', href: 'data:image/png;base64,AAAA', cl: 0.7, cr: 0.7, ct: -2, cb: 3, iw: -5, ih: 100}]})?.els[0];
    expect(e?.cl).toBe(0.7);
    expect(e?.cr).toBeCloseTo(0.25);
    expect(e?.ct).toBe(0);
    expect(e?.cb).toBeCloseTo(0.95);
    expect([e?.iw, e?.ih]).toEqual([0, 100]);
  });
});
