import {useEffect, useLayoutEffect, useRef} from 'react';
import type {PointerEvent} from 'react';
import {drawRuler} from '../lib/ruler';
import {getApi, useSnapshot} from '../store/editorStore';
import type {Snapshot} from '../store/editorStore';

function redraw(s: Snapshot): void {
  const cv = document.getElementById('cv');
  const sg = document.getElementById('sg');
  const rh = document.getElementById('rh') as HTMLCanvasElement | null;
  const rv = document.getElementById('rv') as HTMLCanvasElement | null;
  if (!cv || !sg || !rh || !rv) return;
  const r = cv.getBoundingClientRect();
  const sr = sg.getBoundingClientRect();
  const color = getComputedStyle(document.body).getPropertyValue('--tx2');
  drawRuler(rh, {horizontal: true, origin: r.left - sr.left, max: s.S.w, zoom: s.zoom, color});
  drawRuler(rv, {horizontal: false, origin: r.top - sr.top, max: s.S.h, zoom: s.zoom, color});
}

/** Réguas em mm; arrastar a partir delas cria guias. */
export default function Rulers() {
  const snap = useSnapshot();
  const cur = useRef<Snapshot | null>(null);
  cur.current = snap;
  useLayoutEffect(() => {
    if (snap) redraw(snap);
  });
  useEffect(() => {
    const again = () => {
      if (cur.current) redraw(cur.current);
    };
    const sg = document.getElementById('sg');
    sg?.addEventListener('scroll', again);
    window.addEventListener('resize', again);
    const mo = new MutationObserver(again); // troca de tema
    mo.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    return () => {
      sg?.removeEventListener('scroll', again);
      window.removeEventListener('resize', again);
      mo.disconnect();
    };
  }, []);
  return (
    <>
      <canvas id="rh" aria-label="Régua horizontal" onPointerDown={(e: PointerEvent<HTMLCanvasElement>) => getApi()?.guideNew('h', e)} />
      <canvas id="rv" aria-label="Régua vertical" onPointerDown={(e: PointerEvent<HTMLCanvasElement>) => getApi()?.guideNew('v', e)} />
    </>
  );
}
