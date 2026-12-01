import {describe, expect, it} from 'vitest';
import {blank} from '../lib/model';
import {History} from './history';

const withBg = (bg: string) => ({...blank(), bg});

describe('History', () => {
  it('desfaz e refaz', () => {
    const h = new History();
    h.push(withBg('#111111'));
    expect(h.undo(withBg('#222222'))?.bg).toBe('#111111');
    expect(h.canRedo).toBe(true);
    expect(h.redo(withBg('#111111'))?.bg).toBe('#222222');
  });
  it('devolve null quando não há o que desfazer/refazer', () => {
    const h = new History();
    expect(h.undo(blank())).toBeNull();
    expect(h.redo(blank())).toBeNull();
  });
  it('uma nova alteração limpa o refazer', () => {
    const h = new History();
    h.push(withBg('#111111'));
    h.undo(withBg('#222222'));
    h.push(withBg('#333333'));
    expect(h.canRedo).toBe(false);
  });
  it('respeita o limite de passos', () => {
    const h = new History(3);
    for (let i = 0; i < 5; i++) h.push(withBg('#00000' + i));
    let n = 0;
    while (h.undo(blank())) n++;
    expect(n).toBe(3);
  });
});
