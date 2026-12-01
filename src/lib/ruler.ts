export interface RulerParams {
  horizontal: boolean;
  origin: number; // posição (px) do 0 mm dentro da régua
  max: number; // tamanho do documento (mm)
  zoom: number; // px por mm
  color: string;
}

/** Desenha uma régua em mm (marcas principais com número e secundárias menores). */
export function drawRuler(c: HTMLCanvasElement, p: RulerParams): void {
  const d = window.devicePixelRatio || 1;
  const W = c.clientWidth, H = c.clientHeight;
  c.width = W * d;
  c.height = H * d;
  const g = c.getContext('2d');
  if (!g) return;
  g.scale(d, d);
  g.fillStyle = p.color;
  g.strokeStyle = p.color;
  g.font = '8px "IBM Plex Mono",monospace';
  g.lineWidth = 1;
  const L = p.horizontal ? W : H;
  const T = p.horizontal ? H : W;
  const st = [1, 2, 5, 10, 20, 50, 100].find((x) => x * p.zoom >= 36) ?? 100;
  const mn = st % 5 ? st / 2 : st / 5;
  for (let m = 0; m <= p.max + 1e-6; m += mn) {
    const x = p.origin + m * p.zoom;
    if (x < 0 || x > L) continue;
    const major = Math.abs(m / st - Math.round(m / st)) < 1e-6;
    const len = major ? T : T * 0.45;
    g.beginPath();
    if (p.horizontal) { g.moveTo(x + 0.5, T); g.lineTo(x + 0.5, T - len); } else { g.moveTo(T, x + 0.5); g.lineTo(T - len, x + 0.5); }
    g.stroke();
    if (major) {
      const t = String(Math.round(m * 100) / 100);
      if (p.horizontal) g.fillText(t, x + 2, 8); else g.fillText(t, 1, x + 9);
    }
  }
}
