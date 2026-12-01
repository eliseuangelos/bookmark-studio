import {describe, expect, it} from 'vitest';
import {mk} from '../lib/model';
import {groupUnits, selectedIds, toggleIds} from './selection';

const a = mk('rect');
const b = mk('rect');
const c = mk('rect');
a.g = 'g1';
b.g = 'g1';
const els = [a, b, c];

describe('seleção', () => {
  it('expande grupos', () => {
    expect(selectedIds(els, a.id, [])).toEqual([a.id, b.id]);
  });
  it('junta principal e extras, ignorando ids inexistentes', () => {
    expect(selectedIds(els, null, [c.id])).toEqual([c.id]);
    expect(selectedIds(els, 'nao-existe', [])).toEqual([]);
  });
  it('alterna elementos e grupos', () => {
    expect(toggleIds(els, [c.id], a)).toEqual([c.id, a.id, b.id]);
    expect(toggleIds(els, [a.id, b.id, c.id], a)).toEqual([c.id]);
  });
  it('conta cada grupo como uma unidade', () => {
    const u = groupUnits(els, [a.id, b.id, c.id]);
    expect(u).toHaveLength(2);
    expect(u[0]).toHaveLength(2);
  });
});
