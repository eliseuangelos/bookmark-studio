import {describe, expect, it} from 'vitest';
import {wrapParagraph, wrapText} from './wrap';

const m = (s: string): number => s.length; // 1 mm por letra

describe('quebra automática', () => {
  it('quebra nos espaços sem passar da largura', () => {
    expect(wrapParagraph('aaa bbb ccc', 7, m)).toEqual(['aaa bbb', 'ccc']);
    expect(wrapParagraph('aaa bbb ccc', 5, m)).toEqual(['aaa', 'bbb', 'ccc']);
    expect(wrapParagraph('aaa bbb ccc', 20, m)).toEqual(['aaa bbb ccc']);
  });
  it('mantém uma palavra maior que a caixa numa linha só', () => {
    expect(wrapParagraph('abcdefghij kl', 4, m)).toEqual(['abcdefghij', 'kl']);
  });
  it('preserva linhas em branco e ignora o espaço no fim', () => {
    expect(wrapText('aa\n\nbb', 10, m)).toEqual(['aa', '', 'bb']);
    expect(wrapParagraph('aaa bbb ', 3, m)).toEqual(['aaa', 'bbb']);
  });
  it('sem largura, só as quebras manuais valem', () => {
    expect(wrapText('aaa bbb\nccc', null, m)).toEqual(['aaa bbb', 'ccc']);
  });
});
