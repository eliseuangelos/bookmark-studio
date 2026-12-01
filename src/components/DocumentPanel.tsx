import {useRef, useState} from 'react';
import {toUnit} from '../lib/units';
import type {Unit} from '../lib/units';
import {getApi, useSnapshot} from '../store/editorStore';
import ColorField from './ColorField';

interface NumProps {
  label: string;
  value: number;
  min: string;
  onChange: (n: number) => void;
}

/** Campo numérico que mostra o texto digitado enquanto edita e o valor do projeto depois. */
function NumField({label, value, min, onChange}: NumProps) {
  const [txt, setTxt] = useState<string | null>(null);
  return (
    <label>{label}
      <input type="number" min={min} value={txt ?? String(value)}
        onChange={(e) => { setTxt(e.target.value); onChange(+e.target.value); }}
        onBlur={() => { setTxt(null); getApi()?.endEdit(); }} />
    </label>
  );
}

function Check({label, on, onChange, wide}: {label: string; on: boolean; onChange: (v: boolean) => void; wide?: boolean}) {
  return (
    <label style={{flexDirection: 'row', alignItems: 'center', gap: '6px', ...(wide ? {gridColumn: '1/-1'} : {})}}>
      <input type="checkbox" checked={on} style={{minHeight: '0', width: 'auto'}} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** Tamanho, unidade, margem, grade, fundo e auxiliares do documento. */
export default function DocumentPanel() {
  const snap = useSnapshot();
  const file = useRef<HTMLInputElement>(null);
  if (!snap) return <div className="g" />;
  const {S, view} = snap;
  const api = () => getApi();
  const min = String(toUnit(10, view.unit));
  return (
    <div className="g">
      <NumField label="Largura" value={toUnit(S.w, view.unit)} min={min} onChange={(n) => api()?.setDoc('w', n)} />
      <NumField label="Altura" value={toUnit(S.h, view.unit)} min={min} onChange={(n) => api()?.setDoc('h', n)} />
      <label>Unidade
        <select value={view.unit} onChange={(e) => api()?.setView('unit', e.target.value as Unit)}>
          <option>mm</option><option>cm</option><option>pol</option>
        </select>
      </label>
      <Check label="Bloquear proporção" on={view.lock} onChange={(v) => api()?.setView('lock', v)} />
      <button type="button" style={{gridColumn: '1/-1'}} onClick={() => api()?.orient()}>Girar orientação</button>
      <NumField label="Margem esq. (mm)" value={S.m.l} min="0" onChange={(n) => api()?.setDoc('ml', n)} />
      <NumField label="Margem dir. (mm)" value={S.m.r} min="0" onChange={(n) => api()?.setDoc('mr', n)} />
      <NumField label="Margem sup. (mm)" value={S.m.t} min="0" onChange={(n) => api()?.setDoc('mt', n)} />
      <NumField label="Margem inf. (mm)" value={S.m.b} min="0" onChange={(n) => api()?.setDoc('mb', n)} />
      <Check label="Mostrar margens" on={view.margins} wide onChange={(v) => api()?.setView('margins', v)} />
      <button type="button" style={{gridColumn: '1/-1'}} onClick={() => api()?.fitToMargins()}>Ajustar itens às margens</button>
      <NumField label="Grade (mm)" value={S.gs || 5} min="1" onChange={(n) => api()?.setDoc('gs', n)} />
      <label style={{gridColumn: '1/-1'}}>Cor de fundo
        <ColorField k="bg" value={S.bg} set={(_, v) => api()?.setDoc('bg', v)} />
      </label>
      <button type="button" onClick={() => file.current?.click()}>Imagem de fundo…</button>
      <select aria-label="Ajuste do fundo" value={S.bi ? S.bi.fit : ''}
        onChange={(e) => {
          const v = e.target.value as '' | 'slice' | 'meet';
          if (v && !S.bi) file.current?.click();
          else api()?.bgFit(v);
        }}>
        <option value="">Sem imagem</option>
        <option value="slice">Cobrir</option>
        <option value="meet">Conter</option>
      </select>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) api()?.bgImage(f); }} />
      <Check label="Mostrar grade" on={view.grid} onChange={(v) => api()?.setView('grid', v)} />
      <Check label="Snap" on={view.snap} onChange={(v) => api()?.setView('snap', v)} />
      <Check label="Ocultar auxiliares" on={view.hide} wide onChange={(v) => api()?.setView('hide', v)} />
      <button type="button" style={{gridColumn: '1/-1'}} onClick={() => api()?.clearGuides()}>Limpar guias</button>
    </div>
  );
}
