/** Converte um arquivo WOFF (tabelas com zlib) do Fontsource em TrueType/OpenType (sfnt) e devolve os bytes. */
export async function ttfBytes(id: string, d: string): Promise<Uint8Array> {
  const nm = `latin-${d}00-normal.woff`;
  let ab: ArrayBuffer | undefined;
  for (const u of [`fonts/${id}-${nm}`, `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/${nm}`]) {
    try {
      const r = await fetch(u);
      if (r.ok) {
        ab = await r.arrayBuffer();
        break;
      }
    } catch {
      /* tenta a próxima origem */
    }
  }
  if (!ab) throw new Error('fonte ' + id);
  const v = new DataView(ab);
  const n = v.getUint16(12);
  const tb: {t: number; o: number; c: number; l: number; k: number; d?: Uint8Array}[] = [];
  for (let i = 0; i < n; i++) {
    const o = 44 + i * 20;
    tb.push({t: v.getUint32(o), o: v.getUint32(o + 4), c: v.getUint32(o + 8), l: v.getUint32(o + 12), k: v.getUint32(o + 16)});
  }
  for (const t of tb) {
    let x = new Uint8Array(ab, t.o, t.c);
    if (t.c < t.l) x = new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    t.d = x;
  }
  let off = 12 + 16 * n;
  const out = new Uint8Array(off + tb.reduce((a, t) => a + ((t.l + 3) & ~3), 0));
  const w = new DataView(out.buffer);
  const e = Math.floor(Math.log2(n));
  w.setUint32(0, v.getUint32(4));
  w.setUint16(4, n);
  w.setUint16(6, 16 * 2 ** e);
  w.setUint16(8, e);
  w.setUint16(10, 16 * n - 16 * 2 ** e);
  tb.forEach((t, i) => {
    const o = 12 + i * 16;
    w.setUint32(o, t.t);
    w.setUint32(o + 4, t.k);
    w.setUint32(o + 8, off);
    w.setUint32(o + 12, t.l);
    out.set(t.d!, off);
    off += (t.l + 3) & ~3;
  });
  return out;
}

/** O mesmo arquivo em base64 (para registrar a fonte no jsPDF). */
export async function ttf(id: string, d: string): Promise<string> {
  const out = await ttfBytes(id, d);
  let s = '';
  for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.subarray(i, i + 8192));
  return btoa(s);
}
