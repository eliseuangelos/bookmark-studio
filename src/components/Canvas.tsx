import type {MouseEvent, PointerEvent} from 'react';
import {getApi, useSnapshot} from '../store/editorStore';

/** Canvas SVG: a arte e os auxiliares vêm do motor; os eventos de ponteiro voltam para ele. */
export default function Canvas() {
  const snap = useSnapshot();
  const w = snap ? snap.S.w : 50;
  const h = snap ? snap.S.h : 150;
  const z = snap ? snap.zoom : 3;
  return (
    <svg
      id="cv"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${w} ${h}`}
      style={{width: w * z, height: h * z}}
      onPointerDown={(e: PointerEvent<SVGSVGElement>) => getApi()?.pointerDown(e)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => getApi()?.pointerMove(e)}
      onPointerUp={() => getApi()?.pointerUp()}
      onDoubleClick={(e: MouseEvent<SVGSVGElement>) => getApi()?.dblClick(e)}
      dangerouslySetInnerHTML={{__html: snap ? snap.svg : ''}}
    />
  );
}
