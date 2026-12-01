import {describe, expect, it} from 'vitest';
import {imagePlacement} from './imagecrop';
import type {CropInput} from './imagecrop';

const base: CropInput = {x: 0, y: 0, w: 40, h: 40, iw: 200, ih: 100, cl: 0, ct: 0, cr: 0, cb: 0, fit: 'cover', pos: 'xMidYMid'};

describe('imagePlacement', () => {
  it('sem recorte ou sem tamanho original não há posicionamento', () => {
    expect(imagePlacement(base)).toBeNull();
    expect(imagePlacement({...base, cl: 0.5, iw: 0})).toBeNull();
  });
  it('cobrir: a parte recortada preenche a caixa', () => {
    const p = imagePlacement({...base, cl: 0.5});
    expect(p?.x).toBeCloseTo(-40);
    expect(p?.y).toBeCloseTo(0);
    expect(p?.w).toBeCloseTo(80);
    expect(p?.h).toBeCloseTo(40);
    expect([p?.clip.x, p?.clip.y, p?.clip.w, p?.clip.h]).toEqual([0, 0, 40, 40]);
  });
  it('conter: a região inteira cabe e o recorte acompanha a região', () => {
    const p = imagePlacement({...base, cl: 0.5, h: 20, fit: 'contain'});
    expect(p?.clip.x).toBeCloseTo(10);
    expect(p?.clip.w).toBeCloseTo(20);
    expect(p?.clip.h).toBeCloseTo(20);
  });
  it('o foco (pos) escolhe o alinhamento no modo cobrir', () => {
    expect(imagePlacement({...base, cr: 0.5, h: 20})?.y).toBeCloseTo(-10);
    expect(imagePlacement({...base, cr: 0.5, h: 20, pos: 'xMidYMin'})?.y).toBeCloseTo(0);
  });
});
