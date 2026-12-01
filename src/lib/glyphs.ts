import type {Cmd} from './pathdata';

/** Fonte TrueType (glifos `glyf`) pronta para extrair contornos, larguras e kerning. */
export interface Font {
  unitsPerEm: number;
  glyphIndex(cp: number): number;
  advance(gid: number): number;
  outline(gid: number): Cmd[]; // unidades da fonte, eixo y para cima
  kern(left: number, right: number): number;
  underline: {position: number; thickness: number};
}

interface Pt { x: number; y: number; on: boolean }

/** Lê uma fonte TrueType (tabelas head, maxp, hhea, hmtx, cmap, loca, glyf, kern, GPOS, post). */
export function parseFont(data: ArrayBuffer | Uint8Array): Font {
  const dv = data instanceof Uint8Array ? new DataView(data.buffer, data.byteOffset, data.byteLength) : new DataView(data);
  const u8 = (o: number): number => dv.getUint8(o);
  const u16 = (o: number): number => dv.getUint16(o);
  const i16 = (o: number): number => dv.getInt16(o);
  const u32 = (o: number): number => dv.getUint32(o);
  const tag = (o: number): string => String.fromCharCode(u8(o), u8(o + 1), u8(o + 2), u8(o + 3));

  const T = new Map<string, number>();
  for (let i = 0, n = u16(4); i < n; i++) T.set(tag(12 + i * 16), u32(12 + i * 16 + 8));
  const need = (t: string): number => {
    const o = T.get(t);
    if (o === undefined) throw new Error(`Fonte sem a tabela ${t} (contornos TrueType necessários)`);
    return o;
  };
  const glyf = need('glyf'), loca = need('loca'), head = need('head'), hhea = need('hhea'), hmtx = need('hmtx'), cmapT = need('cmap');
  const unitsPerEm = u16(head + 18);
  const longLoca = i16(head + 50) === 1;
  const numH = u16(hhea + 34);

  // ---------------------------------------------------------------- cmap (formatos 4 e 12)
  const glyphIndex = ((): ((cp: number) => number) => {
    let best: {off: number; fmt: number} | null = null;
    for (let i = 0, n = u16(cmapT + 2); i < n; i++) {
      const pid = u16(cmapT + 4 + i * 8), eid = u16(cmapT + 6 + i * 8), off = cmapT + u32(cmapT + 8 + i * 8);
      const fmt = u16(off);
      const unicode = pid === 0 || (pid === 3 && (eid === 1 || eid === 10));
      if (unicode && (fmt === 12 || (fmt === 4 && (!best || best.fmt !== 12)))) best = {off, fmt};
    }
    if (!best) throw new Error('Fonte sem cmap Unicode');
    const off = best.off;
    if (best.fmt === 12) {
      const groups = u32(off + 12);
      return (cp) => {
        let lo = 0, hi = groups - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1, g = off + 16 + mid * 12, s = u32(g), e = u32(g + 4);
          if (cp < s) hi = mid - 1; else if (cp > e) lo = mid + 1; else return u32(g + 8) + (cp - s);
        }
        return 0;
      };
    }
    const segX2 = u16(off + 6), seg = segX2 / 2;
    const endC = off + 14, startC = endC + segX2 + 2, delta = startC + segX2, range = delta + segX2;
    return (cp) => {
      if (cp > 0xffff) return 0;
      for (let i = 0; i < seg; i++) {
        if (cp > u16(endC + i * 2)) continue;
        const st = u16(startC + i * 2);
        if (cp < st) return 0;
        const ro = u16(range + i * 2), d = i16(delta + i * 2);
        if (ro === 0) return (cp + d) & 0xffff;
        const g = u16(range + i * 2 + ro + (cp - st) * 2);
        return g === 0 ? 0 : (g + d) & 0xffff;
      }
      return 0;
    };
  })();

  const advance = (gid: number): number => u16(hmtx + (gid < numH ? gid : numH - 1) * 4);

  // ---------------------------------------------------------------- contornos (glyf)
  const range = (gid: number): [number, number] =>
    longLoca ? [u32(loca + gid * 4), u32(loca + gid * 4 + 4)] : [u16(loca + gid * 2) * 2, u16(loca + gid * 2 + 2) * 2];
  const f2 = (o: number): number => i16(o) / 16384;

  function contours(gid: number, depth: number): Pt[][] {
    const [s, e] = range(gid);
    if (e <= s) return [];
    const g = glyf + s;
    const nc = i16(g);
    let p = g + 10;
    if (nc >= 0) {
      const ends: number[] = [];
      for (let i = 0; i < nc; i++) ends.push(u16(p + i * 2));
      p += nc * 2;
      const n = nc ? ends[nc - 1] + 1 : 0;
      p += 2 + u16(p); // pula as instruções
      const flags: number[] = [];
      while (flags.length < n) {
        const f = u8(p++);
        flags.push(f);
        if (f & 8) for (let r = u8(p++); r > 0; r--) flags.push(f);
      }
      const coord = (short: number, same: number): number[] => {
        const out: number[] = [];
        let v = 0;
        for (const f of flags) {
          if (f & short) { const d = u8(p++); v += f & same ? d : -d; }
          else if (!(f & same)) { v += i16(p); p += 2; }
          out.push(v);
        }
        return out;
      };
      const xs = coord(2, 16);
      const ys = coord(4, 32);
      const out: Pt[][] = [];
      let from = 0;
      for (const en of ends) {
        const c: Pt[] = [];
        for (let i = from; i <= en; i++) c.push({x: xs[i], y: ys[i], on: (flags[i] & 1) !== 0});
        out.push(c);
        from = en + 1;
      }
      return out;
    }
    // glifo composto (acentos etc.)
    const out: Pt[][] = [];
    if (depth > 8) return out;
    for (let more = true; more; ) {
      const fl = u16(p), gi = u16(p + 2);
      p += 4;
      let dx = 0, dy = 0;
      if (fl & 1) { if (fl & 2) { dx = i16(p); dy = i16(p + 2); } p += 4; }
      else { if (fl & 2) { dx = dv.getInt8(p); dy = dv.getInt8(p + 1); } p += 2; }
      let a = 1, b = 0, c = 0, d = 1;
      if (fl & 8) { a = d = f2(p); p += 2; }
      else if (fl & 0x40) { a = f2(p); d = f2(p + 2); p += 4; }
      else if (fl & 0x80) { a = f2(p); b = f2(p + 2); c = f2(p + 4); d = f2(p + 6); p += 8; }
      for (const ct of contours(gi, depth + 1)) out.push(ct.map((q) => ({x: a * q.x + c * q.y + dx, y: b * q.x + d * q.y + dy, on: q.on})));
      more = (fl & 0x20) !== 0;
    }
    return out;
  }

  /** Pontos de um contorno -> comandos M/L/Q/Z (pontos fora da curva implicam pontos médios). */
  function toCmds(c: Pt[]): Cmd[] {
    if (!c.length) return [];
    const k = c.findIndex((p) => p.on);
    let sx: number, sy: number, seq: Pt[];
    if (k >= 0) { sx = c[k].x; sy = c[k].y; seq = c.slice(k + 1).concat(c.slice(0, k)); }
    else { sx = (c[c.length - 1].x + c[0].x) / 2; sy = (c[c.length - 1].y + c[0].y) / 2; seq = c; }
    const out: Cmd[] = [['M', sx, sy]];
    let off: Pt | null = null;
    for (const p of seq) {
      if (p.on) { if (off) { out.push(['Q', off.x, off.y, p.x, p.y]); off = null; } else out.push(['L', p.x, p.y]); }
      else { if (off) out.push(['Q', off.x, off.y, (off.x + p.x) / 2, (off.y + p.y) / 2]); off = p; }
    }
    if (off) out.push(['Q', off.x, off.y, sx, sy]);
    out.push(['Z']);
    return out;
  }
  const cache = new Map<number, Cmd[]>();
  const outline = (gid: number): Cmd[] => {
    let c = cache.get(gid);
    if (!c) { c = contours(gid, 0).flatMap(toCmds); cache.set(gid, c); }
    return c;
  };

  // ---------------------------------------------------------------- kerning (kern v0 e GPOS PairPos)
  const pairFns: ((l: number, r: number) => number | undefined)[] = [];
  const coverage = (off: number): ((g: number) => number) => {
    const fmt = u16(off), n = u16(off + 2);
    return (g) => {
      let lo = 0, hi = n - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (fmt === 1) { const v = u16(off + 4 + mid * 2); if (v === g) return mid; if (v < g) lo = mid + 1; else hi = mid - 1; }
        else { const r = off + 4 + mid * 6, s = u16(r), e = u16(r + 2); if (g < s) hi = mid - 1; else if (g > e) lo = mid + 1; else return u16(r + 4) + g - s; }
      }
      return -1;
    };
  };
  const classOf = (off: number, g: number): number => {
    if (u16(off) === 1) { const s = u16(off + 2), n = u16(off + 4); return g >= s && g < s + n ? u16(off + 6 + (g - s) * 2) : 0; }
    for (let lo = 0, hi = u16(off + 2) - 1; lo <= hi; ) {
      const mid = (lo + hi) >> 1, r = off + 4 + mid * 6, s = u16(r), e = u16(r + 2);
      if (g < s) hi = mid - 1; else if (g > e) lo = mid + 1; else return u16(r + 4);
    }
    return 0;
  };
  const pairPos = (sub: number): void => {
    const fmt = u16(sub), cov = coverage(sub + u16(sub + 2)), vf1 = u16(sub + 4), vf2 = u16(sub + 6);
    const bits = (v: number): number => { let c = 0; for (let x = v; x; x >>= 1) c += x & 1; return c; };
    const xa = vf1 & 4 ? bits(vf1 & 3) * 2 : -1; // posição do XAdvance no registro
    const s1 = bits(vf1) * 2, rec = s1 + bits(vf2) * 2;
    if (fmt === 1) {
      const cnt = u16(sub + 8);
      pairFns.push((l, r) => {
        const ci = cov(l);
        if (ci < 0 || ci >= cnt) return undefined;
        const ps = sub + u16(sub + 10 + ci * 2), n = u16(ps), size = 2 + rec;
        for (let lo = 0, hi = n - 1; lo <= hi; ) {
          const mid = (lo + hi) >> 1, o = ps + 2 + mid * size, g = u16(o);
          if (g === r) return xa >= 0 ? i16(o + 2 + xa) : 0;
          if (g < r) lo = mid + 1; else hi = mid - 1;
        }
        return undefined;
      });
    } else if (fmt === 2) {
      const cd1 = sub + u16(sub + 8), cd2 = sub + u16(sub + 10), c1n = u16(sub + 12), c2n = u16(sub + 14);
      pairFns.push((l, r) => {
        if (cov(l) < 0) return undefined;
        const c1 = classOf(cd1, l), c2 = classOf(cd2, r);
        if (c1 >= c1n || c2 >= c2n) return undefined;
        return xa >= 0 ? i16(sub + 16 + (c1 * c2n + c2) * rec + xa) : 0;
      });
    }
  };
  const gpos = T.get('GPOS');
  if (gpos !== undefined) {
    const feats = gpos + u16(gpos + 6), lookups = gpos + u16(gpos + 8);
    const idx = new Set<number>();
    for (let i = 0, n = u16(feats); i < n; i++) {
      if (tag(feats + 2 + i * 6) !== 'kern') continue;
      const f = feats + u16(feats + 2 + i * 6 + 4);
      for (let j = 0, m = u16(f + 2); j < m; j++) idx.add(u16(f + 4 + j * 2));
    }
    for (const li of [...idx].sort((a, b) => a - b)) {
      const lk = lookups + u16(lookups + 2 + li * 2);
      for (let k = 0, n = u16(lk + 4); k < n; k++) {
        let sub = lk + u16(lk + 6 + k * 2), type = u16(lk);
        if (type === 9 && u16(sub) === 1) { type = u16(sub + 2); sub += u32(sub + 4); }
        if (type === 2) pairPos(sub);
      }
    }
  }
  const kernT = T.get('kern');
  const kernMap = new Map<number, number>();
  if (kernT !== undefined && u16(kernT) === 0) {
    let o = kernT + 4;
    for (let t = 0, nt = u16(kernT + 2); t < nt; t++) {
      const len = u16(o + 2), cov = u16(o + 4);
      if (cov >> 8 === 0 && cov & 1) for (let i = 0, np = u16(o + 6); i < np; i++) kernMap.set(u16(o + 14 + i * 6) * 65536 + u16(o + 16 + i * 6), i16(o + 18 + i * 6));
      o += len;
    }
  }
  const kern = (l: number, r: number): number => {
    for (const f of pairFns) { const v = f(l, r); if (v !== undefined) return v; }
    return kernMap.get(l * 65536 + r) ?? 0;
  };

  const post = T.get('post');
  const underline = post !== undefined ? {position: i16(post + 8), thickness: i16(post + 10)} : {position: -unitsPerEm * 0.1, thickness: unitsPerEm * 0.05};
  return {unitsPerEm, glyphIndex, advance, outline, kern, underline};
}

/** Largura (mm) de uma linha: avanços dos glifos + kerning + espaçamento entre letras (o último inclusive). */
export function lineWidth(font: Font, line: string, fs: number, ls: number): number {
  const k = fs / font.unitsPerEm;
  const ids = Array.from(line).map((ch) => font.glyphIndex(ch.codePointAt(0) as number));
  return ids.reduce((a, g, j) => a + font.advance(g) * k + ls + (j < ids.length - 1 ? font.kern(g, ids[j + 1]) * k : 0), 0);
}

export interface TextStyle {
  fs: number; // tamanho (mm)
  ls: number; // espaçamento entre letras (mm)
  lh: number; // altura da linha (múltiplo do tamanho)
  al: 'start' | 'middle' | 'end';
  italic: boolean;
  underline: boolean;
}

/**
 * Converte texto em contornos (mm, eixo y para baixo), com a mesma geometria do <text> do editor:
 * linha de base em y + fs·(lh·i + 0,95), alinhamento pela largura w, kerning da fonte e itálico sintético.
 */
export function textToCurves(font: Font, text: string | string[], x: number, y: number, w: number, st: TextStyle): Cmd[] {
  const k = st.fs / font.unitsPerEm;
  const out: Cmd[] = [];
  (Array.isArray(text) ? text : text.split('\n')).forEach((line, i) => {
    const base = y + st.fs * (st.lh * i + 0.95);
    const ids = Array.from(line).map((ch) => font.glyphIndex(ch.codePointAt(0) as number));
    const adv = ids.map((g, j) => font.advance(g) * k + st.ls + (j < ids.length - 1 ? font.kern(g, ids[j + 1]) * k : 0));
    const total = adv.reduce((a, b) => a + b, 0);
    const left = st.al === 'middle' ? x + w / 2 - total / 2 : st.al === 'end' ? x + w - total : x;
    let pen = left;
    ids.forEach((g, j) => {
      if (g !== 0) {
        for (const c of font.outline(g)) {
          if (c[0] === 'Z') { out.push(['Z']); continue; }
          const pts: number[] = [];
          for (let q = 1; q < c.length; q += 2) {
            const fx = c[q] as number, fy = c[q + 1] as number;
            pts.push(pen + fx * k + (st.italic ? 0.25 * fy * k : 0), base - fy * k);
          }
          out.push(c[0] === 'Q' ? ['Q', pts[0], pts[1], pts[2], pts[3]] : [c[0], pts[0], pts[1]]);
        }
      }
      pen += adv[j];
    });
    if (st.underline && ids.length) {
      const t = Math.max(st.fs * 0.03, font.underline.thickness * k);
      const top = base - font.underline.position * k;
      out.push(['M', left, top], ['L', left + total, top], ['L', left + total, top + t], ['L', left, top + t], ['Z']);
    }
  });
  return out;
}
