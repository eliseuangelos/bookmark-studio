// Baixa as fontes abertas (Fontsource, OFL) para public/fonts e deixa o app 100% offline.
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';

const src = readFileSync(new URL('../src/lib/fonts.ts', import.meta.url), 'utf8');
const list = src.match(/const FONTS\s*=\s*"([^"]+)"/)[1].split(';');
const out = new URL('../public/fonts/', import.meta.url);
mkdirSync(out, {recursive: true});

for (const f of list) {
  const [id, , , weights] = f.split('|');
  for (const d of weights) {
    for (const ext of ['woff2', 'woff']) {
      const name = `latin-${d}00-normal.${ext}`;
      const file = new URL(`${id}-${name}`, out);
      if (existsSync(file)) continue;
      const r = await fetch(`https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/${name}`);
      if (r.ok) writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      else console.warn('falhou', id, name);
    }
  }
}
