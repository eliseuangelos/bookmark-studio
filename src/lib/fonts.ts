/** id (Fontsource) | nome | categoria | pesos (4 = 400, 7 = 700). Licenças abertas (OFL e similares). */
export const FONTS = "inter|Inter|Sans|47;roboto|Roboto|Sans|47;open-sans|Open Sans|Sans|47;lato|Lato|Sans|47;montserrat|Montserrat|Sans|47;poppins|Poppins|Sans|47;raleway|Raleway|Sans|47;nunito|Nunito|Sans|47;quicksand|Quicksand|Sans|47;josefin-sans|Josefin Sans|Sans|47;opendyslexic|OpenDyslexic|Sans|47;playfair-display|Playfair Display|Serif|47;lora|Lora|Serif|47;merriweather|Merriweather|Serif|47;eb-garamond|EB Garamond|Serif|47;cormorant-garamond|Cormorant Garamond|Serif|47;libre-baskerville|Libre Baskerville|Serif|47;cinzel|Cinzel|Serif|47;oswald|Oswald|Display|47;bebas-neue|Bebas Neue|Display|4;abril-fatface|Abril Fatface|Display|4;fredoka|Fredoka|Display|47;amatic-sc|Amatic SC|Display|47;dancing-script|Dancing Script|Script|47;pacifico|Pacifico|Script|4;great-vibes|Great Vibes|Script|4;caveat|Caveat|Script|47;lobster|Lobster|Script|4;satisfy|Satisfy|Script|4;ibm-plex-mono|IBM Plex Mono|Mono|47;courier-prime|Courier Prime|Mono|47;special-elite|Special Elite|Mono|4";

export type FontRow = [id: string, name: string, category: string, weights: string];
export const FL: FontRow[] = FONTS.split(';').map((s) => s.split('|') as FontRow);

const FALLBACK: Record<string, string> = {
  Sans: 'system-ui,sans-serif', Serif: 'Georgia,serif', Mono: 'monospace', Script: 'cursive', Display: 'Impact,sans-serif',
};

/** nome da fonte -> valor de font-family (com alternativa genérica). */
export const F: Record<string, string> = {Serif: 'Georgia,serif'};
FL.forEach(([, name, cat]) => {
  F[name] = `"${name}",${FALLBACK[cat]}`;
});
F.Mono = F['IBM Plex Mono'];

/** Registra @font-face: primeiro fonts/ (local), depois o CDN do Fontsource. */
export function injectFonts(): void {
  const st = document.createElement('style');
  st.textContent = FL.map(([id, name, , weights]) =>
    [...weights]
      .map(
        (d) =>
          `@font-face{font-family:"${name}";font-weight:${d}00;font-display:swap;src:url(fonts/${id}-latin-${d}00-normal.woff2) format("woff2"),url(https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${d}00-normal.woff2) format("woff2")}`
      )
      .join('')
  ).join('');
  document.head.append(st);
}

/** Arquivo de fonte (id do Fontsource e peso "4"/"7") usado por um texto, ou null se a fonte não for da lista. */
export function fontKey(ff: string, fw: number): {id: string; weight: string} | null {
  const row = FL.find((f) => f[1] === ff);
  return row ? {id: row[0], weight: fw >= 600 && row[3].includes('7') ? '7' : row[3][0]} : null;
}
