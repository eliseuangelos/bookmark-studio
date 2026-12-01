import {useRef} from 'react';
import {TPL} from '../lib/templates';
import type {AddKind} from '../lib/templates';
import {getApi} from '../store/editorStore';

const BUTTONS: [AddKind | 'image', string][] = [
  ['text', 'Texto'], ['rect', 'Retângulo'], ['ellipse', 'Elipse'], ['image', 'Imagem'],
  ['line', 'Linha'], ['arrow', 'Seta'], ['star', 'Estrela'],
];

/** Botões "Adicionar" e a lista de modelos. */
export default function AddPanel() {
  const file = useRef<HTMLInputElement>(null);
  const api = () => getApi();
  return (
    <>
      <div className="g">
        {BUTTONS.map(([k, label]) => (
          <button key={k} onClick={() => (k === 'image' ? file.current?.click() : api()?.add(k))}>{label}</button>
        ))}
      </div>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple hidden
        onChange={(e) => { api()?.addImages(e.target.files); e.target.value = ''; }} />
      <select value="" aria-label="Modelos" style={{width: '100%', marginTop: '6px'}} onChange={(e) => api()?.template(e.target.value)}>
        <option value="">Modelos…</option>
        {Object.keys(TPL).map((n) => <option key={n}>{n}</option>)}
      </select>
    </>
  );
}
