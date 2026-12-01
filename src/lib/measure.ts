import type {BookmarkElement} from '../types/project';
import {peekFont} from './fontcache';
import {fontKey} from './fonts';
import {lineWidth} from './glyphs';
import {fallbackMeasurer} from './wrap';
import type {Measurer} from './wrap';

/** Mede com a fonte real (mesmas métricas e kerning da conversão em curvas) quando já carregada; senão, estima. */
export const fontMeasurer: Measurer = (e) => {
  const k = fontKey(e.ff, e.fw);
  const font = k ? peekFont(k.id, k.weight) : undefined;
  return font ? (s) => lineWidth(font, s, e.fs, e.ls) : fallbackMeasurer(e);
};

/** Fontes dos textos com quebra automática que ainda não foram carregadas (sem repetições). */
export function missingFonts(els: BookmarkElement[]): {id: string; weight: string}[] {
  const out = new Map<string, {id: string; weight: string}>();
  for (const e of els) {
    if (e.t !== 'text' || !e.wrap) continue;
    const k = fontKey(e.ff, e.fw);
    if (k && !peekFont(k.id, k.weight)) out.set(`${k.id}:${k.weight}`, k);
  }
  return [...out.values()];
}
