import type {BookmarkElement} from '../types/project';

/** Largura (mm) de um trecho de texto, com a fonte, o tamanho e o espaçamento do elemento. */
export type Measure = (s: string) => number;
/** Cria a função de medida de um elemento. */
export type Measurer = (e: BookmarkElement) => Measure;

/** Estimativa para quando a fonte ainda não foi carregada: 0,55 em por letra. */
export const fallbackMeasurer: Measurer = (e) => (s) => s.length * (e.fs * 0.55 + e.ls);

/** Quebra um parágrafo nos espaços (guloso). Uma palavra maior que `maxW` fica sozinha numa linha. */
export function wrapParagraph(p: string, maxW: number, measure: Measure): string[] {
  const words = p.split(' ');
  while (words.length > 1 && words[words.length - 1] === '') words.pop(); // espaço no fim não cria linha
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (!cur || measure(cand) <= maxW) cur = cand;
    else {
      out.push(cur);
      cur = w;
    }
  }
  out.push(cur);
  return out;
}

/** Linhas do texto: `\n` sempre quebra; com `maxW`, quebra também nos espaços. */
export function wrapText(text: string, maxW: number | null, measure: Measure): string[] {
  const paragraphs = text.split('\n');
  return maxW === null ? paragraphs : paragraphs.flatMap((p) => wrapParagraph(p, maxW, measure));
}
