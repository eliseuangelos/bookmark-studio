/** Normaliza #rrggbb (aceita sem #); retorna null se inválido. */
export const hx = (v: string): string | null => {
  let s = v.trim();
  if (s[0] !== '#') s = '#' + s;
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : null;
};
