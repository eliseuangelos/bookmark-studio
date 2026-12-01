import {parseFont} from './glyphs';
import type {Font} from './glyphs';
import {ttfBytes} from './ttf';

const cache = new Map<string, Promise<Font>>();
const loaded = new Map<string, Font>();

/** A fonte, se já foi carregada (acesso síncrono). */
export const peekFont = (id: string, weight: string): Font | undefined => loaded.get(`${id}:${weight}`);

/** Baixa (ou reaproveita do cache) e interpreta a fonte `id` no peso `weight` ("4" = 400, "7" = 700). */
export function loadFont(id: string, weight: string): Promise<Font> {
  const k = `${id}:${weight}`;
  let p = cache.get(k);
  if (!p) {
    p = ttfBytes(id, weight).then(parseFont).then((f) => {
      loaded.set(k, f);
      return f;
    });
    p.catch(() => cache.delete(k)); // permite tentar de novo depois
    cache.set(k, p);
  }
  return p;
}
