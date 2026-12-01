import {FL} from '../lib/fonts';
import type {BookmarkElement} from '../types/project';
import {getApi, useSnapshot} from '../store/editorStore';
import ColorField from './ColorField';
import {COMMON, FIELDS, type Field} from './fields';

type Setter = (k: string, v: string | number) => void;
const CATS = ['Sans', 'Serif', 'Display', 'Script', 'Mono'];
const SHADOW_KEYS = ['shc', 'shx', 'shy', 'sha']; // só aparecem quando há sombra
const ALIGN: [string, string][] = [
  ['l', 'Esquerda'], ['ch', 'Centro H'], ['r', 'Direita'], ['t', 'Topo'], ['cv', 'Centro V'],
  ['b', 'Base'], ['dh', 'Distribuir H'], ['dv', 'Distribuir V'], ['cc', 'Centralizar'],
];

function Toolbar() {
  const act = (kind: 'al' | 'rot' | 'grp', v: string | number) => getApi()?.act(kind, v);
  return (
    <>
      <div className="al">
        {ALIGN.map(([a, t]) => (
          <button key={a} type="button" onClick={() => act('al', a)}>{t}</button>
        ))}
        <button type="button" onClick={() => act('grp', 'gp')}>Agrupar</button>
        <button type="button" onClick={() => act('grp', 'ug')}>Desagrupar</button>
      </div>
      <div className="al" style={{gridTemplateColumns: 'repeat(4,1fr)'}}>
        {[0, 90, 180, 270].map((d) => (
          <button key={d} type="button" onClick={() => act('rot', d)}>{d}°</button>
        ))}
      </div>
    </>
  );
}

function FieldRow({f, e, set}: {f: Field; e: BookmarkElement; set: Setter}) {
  const k = f.k as string;
  const v = e[f.k] as string | number;
  const end = () => getApi()?.endEdit();
  if (f.kind === 'area')
    return (
      <label style={{gridColumn: '1/-1'}}>{f.label}
        <textarea rows={3} defaultValue={String(v)} onChange={(ev) => set(k, ev.target.value)} onBlur={end} />
      </label>
    );
  if (f.kind === 'font')
    return (
      <label style={{gridColumn: '1/-1'}}>{f.label}
        <select defaultValue={String(v)} onChange={(ev) => { set(k, ev.target.value); end(); }}>
          {CATS.map((c) => (
            <optgroup key={c} label={c}>
              {FL.filter((x) => x[2] === c).map((x) => <option key={x[1]}>{x[1]}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
    );
  if (f.kind === 'select')
    return (
      <label>{f.label}
        <select defaultValue={String(v)} onChange={(ev) => { set(k, ev.target.value); end(); }}>
          {f.options?.map((o) => {
            const [v, label] = typeof o === 'string' ? [o, o] : o;
            return <option key={v} value={v}>{label}</option>;
          })}
        </select>
      </label>
    );
  if (f.kind === 'color') return <label>{f.label}<ColorField k={k} value={String(v)} set={set} /></label>;
  if (f.kind === 'text')
    return <label>{f.label}<input defaultValue={String(v)} onChange={(ev) => set(k, ev.target.value)} onBlur={end} /></label>;
  return (
    <label>{f.label}
      <input type="number" step={k === 'op' || k === 'sha' ? 0.1 : 0.5} min={k === 'op' || k === 'sha' ? 0 : undefined} max={k === 'op' || k === 'sha' ? 1 : undefined}
        readOnly={e.t === 'text' && k === 'h'} defaultValue={f.scale ? +(Number(v) * f.scale).toFixed(2) : v}
        onChange={(ev) => set(k, (Number(ev.target.value) || 0) / (f.scale ?? 1))} onBlur={end} />
    </label>
  );
}

export default function PropertiesPanel() {
  const snap = useSnapshot();
  const e = snap ? snap.S.els.find((x) => x.id === snap.sel) : undefined;
  if (!snap || !e)
    return (
      <div id="pr" className="g">
        <p className="mt" style={{gridColumn: '1/-1'}}>Selecione um elemento.</p>
      </div>
    );
  const set: Setter = (k, v) => getApi()?.setProp(k, v);
  return (
    <div id="pr" className="g" key={`${e.id}:${snap.pv}`}>
      <Toolbar />
      {[...COMMON, ...FIELDS[e.t]]
        .filter((f) => e.shd === 'drop' || !SHADOW_KEYS.includes(f.k as string))
        .map((f) => <FieldRow key={f.k} f={f} e={e} set={set} />)}
      {e.t === 'text' && (
        <button type="button" style={{gridColumn: '1/-1'}} onClick={() => void getApi()?.textToCurves()}>
          Converter texto em curvas
        </button>
      )}
      {e.t === 'image' && (
        <button type="button" style={{gridColumn: '1/-1'}} onClick={() => getApi()?.resetCrop()}>
          Redefinir recorte
        </button>
      )}
    </div>
  );
}
