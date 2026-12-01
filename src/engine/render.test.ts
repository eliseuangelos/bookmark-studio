import {describe, expect, it} from 'vitest';
import {blank, mk} from '../lib/model';
import {art, node, overlay, syncTextHeights, textHeight} from './render';

const S = blank();

describe('node', () => {
  it('desenha um retângulo com rotação em torno do centro', () => {
    const e = mk('rect', {x: 1, y: 2, w: 10, h: 20, rx: 2, fill: '#112233', r: 90});
    const s = node(e);
    expect(s).toContain(`data-id="${e.id}"`);
    expect(s).toContain('<rect x="1" y="2" width="10" height="20" rx="2" fill="#112233"/>');
    expect(s).toContain('rotate(90 6 12)');
  });
  it('oculta elementos escondidos e só põe contorno quando há espessura', () => {
    const e = mk('rect', {hide: 1});
    expect(node(e)).toBe('');
    expect(node(mk('rect', {sw: 0.5}))).toContain('stroke="#000000" stroke-width="0.5"');
    expect(node(mk('rect'))).not.toContain('stroke=');
  });
  it('escapa o texto e cria uma linha por tspan', () => {
    const s = node(mk('text', {text: 'a<b\nc', ls: 1}));
    expect(s).toContain('a&lt;b');
    expect(s.match(/<tspan/g)).toHaveLength(2);
    expect(s).toContain('letter-spacing="1"');
    expect(s).toContain('font-family="&quot;Inter&quot;,system-ui,sans-serif"');
  });
  it('área de clique só no modo editor', () => {
    const t = mk('text');
    expect(node(t, true)).toContain('fill-opacity="0"');
    expect(node(t)).not.toContain('fill-opacity="0"');
  });
  it('calcula a altura do texto pelas linhas', () => {
    const t = mk('text', {text: 'a\nb', fs: 6, lh: 1.2});
    expect(textHeight(t)).toBe(14.4);
    syncTextHeights({...S, els: [t]});
    expect(t.h).toBe(14.4);
  });
  it('desenha estrela, linha e seta', () => {
    expect(node(mk('star')).match(/,/g)).toHaveLength(10);
    expect(node(mk('line')).match(/<path/g)).toHaveLength(1);
    expect(node(mk('arrow')).match(/<path/g)).toHaveLength(2);
  });
  it('imagem: aninhada no editor e com clipPath no PDF', () => {
    const e = mk('image', {href: 'data:image/png;base64,AAAA', fit: 'contain'});
    expect(node(e)).toContain('<svg x=');
    expect(node(e)).toContain('xMidYMid meet');
    const p = node(e, false, true);
    expect(p).toContain(`clipPath id="k${e.id}"`);
    expect(p).toContain('xlink:href');
  });
});

describe('art', () => {
  it('estende o fundo à sangria', () => {
    expect(art(S, 2)).toContain('x="-2" y="-2" width="54" height="154"');
  });
  it('inclui a imagem de fundo e os elementos', () => {
    const e = mk('rect');
    const s = art({...S, els: [e], bi: {href: 'data:image/png;base64,AAAA', fit: 'slice'}});
    expect(s).toContain('<image href="data:image/png;base64,AAAA"');
    expect(s).toContain(e.id);
  });
});

describe('overlay', () => {
  const none = {selected: [], grid: false, margins: true, hideHelpers: false};
  it('mostra margens por padrão e a grade quando pedida', () => {
    expect(overlay(S, none)).toContain('stroke-dasharray="4 3"');
    const g = overlay(S, {...none, grid: true});
    expect(g).toContain('M5 0V150');
    expect(g).toContain('M0 5H50');
  });
  it('oculta os auxiliares', () => {
    const s = overlay({...S, gd: [{a: 'v', p: 10}]}, {...none, grid: true, hideHelpers: true});
    expect(s).toBe('');
  });
  it('seleção única tem alça de redimensionar; múltipla tem contornos', () => {
    const a = mk('rect');
    const b = mk('rect');
    expect(overlay(S, {...none, selected: [a], primary: a})).toContain('data-h="1"');
    const m = overlay(S, {...none, selected: [a, b], primary: a});
    expect(m).not.toContain('data-h="1"');
    expect(m).toContain('stroke-dasharray="3 2"');
  });
  it('desenha guias com área de arraste', () => {
    expect(overlay({...S, gd: [{a: 'h', p: 40}]}, none)).toContain('data-gd="0"');
  });
});

describe('node (caminhos)', () => {
  it('desenha um caminho escalado para a caixa do elemento', () => {
    const s = node(mk('path', {x: 1, y: 2, w: 20, h: 10, pw: 10, ph: 10, d: 'M0 0 L10 0 Z', fill: '#112233'}));
    expect(s).toContain('d="M0 0 L10 0 Z"');
    expect(s).toContain('transform="translate(1 2) scale(2 1)"');
    expect(s).toContain('fill="#112233"');
  });
});

describe('overlay (margens independentes)', () => {
  const o = {selected: [], grid: false, margins: true, hideHelpers: false};
  it('desenha a área segura com margens diferentes', () => {
    expect(overlay({...S, m: {l: 3, r: 10, t: 4, b: 20}}, o)).toContain('x="3" y="4" width="37" height="126"');
  });
  it('não desenha quando desligadas ou quando não há margens', () => {
    expect(overlay(S, {...o, margins: false})).toBe('');
    expect(overlay({...S, m: {l: 0, r: 0, t: 0, b: 0}}, o)).toBe('');
  });
});

describe('node (quebra automática e sombra)', () => {
  const um = () => (s: string) => s.length; // 1 mm por letra
  it('quebra o texto pela largura da caixa e ajusta a altura', () => {
    const t = mk('text', {text: 'aaa bbb ccc', w: 7, fs: 5, lh: 1});
    expect(node(t, false, false, um).match(/<tspan/g)).toHaveLength(2);
    expect(textHeight(t, um)).toBe(10);
    expect(node({...t, wrap: 0}, false, false, um).match(/<tspan/g)).toHaveLength(1);
  });
  it('desenha a sombra por baixo, deslocada e com a própria cor e opacidade', () => {
    const t = mk('text', {text: 'A', x: 5, y: 5, w: 20, shd: 'drop', shx: 1, shy: 2, shc: '#112233', sha: 0.4});
    const s = node(t);
    expect(s.match(/<text/g)).toHaveLength(2);
    const sombra = s.slice(s.indexOf('<text'), s.indexOf('</text>'));
    expect(sombra).toContain('fill="#112233"');
    expect(sombra).toContain('opacity="0.4"');
    expect(sombra).toContain('x="6"');
    const ys = [...s.matchAll(/<tspan x="[\d.]+" y="([\d.]+)"/g)].map((m) => +m[1]);
    expect(ys[0] - ys[1]).toBeCloseTo(2);
  });
  it('sem sombra, só um texto', () => {
    expect(node(mk('text')).match(/<text/g)).toHaveLength(1);
  });
});

describe('overlay (guias inteligentes)', () => {
  const o = {selected: [], grid: false, margins: false, hideHelpers: false, smart: [{a: 'v' as const, p: 20}, {a: 'h' as const, p: 70}]};
  it('desenha as linhas de alinhamento e as esconde com os auxiliares', () => {
    const s = overlay(S, o);
    expect(s).toContain('x1="20" y1="0" x2="20" y2="150"');
    expect(s).toContain('x1="0" y1="70" x2="50" y2="70"');
    expect(overlay(S, {...o, hideHelpers: true})).toBe('');
  });
});

describe('node (imagem com recorte)', () => {
  const img = mk('image', {x: 0, y: 0, w: 40, h: 40, iw: 200, ih: 100, cl: 0.5, href: 'data:image/png;base64,AAAA'});
  it('usa clipPath e posiciona a imagem inteira para mostrar só o recorte', () => {
    const s = node(img);
    expect(s).toContain('<clipPath');
    expect(s).toContain('preserveAspectRatio="none"');
    expect(node(img, false, true)).toContain('xlink:href');
  });
  it('sem recorte mantém o desenho anterior', () => {
    expect(node({...img, cl: 0})).toContain('<svg x=');
  });
});
