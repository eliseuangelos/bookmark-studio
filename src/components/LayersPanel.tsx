import type {BookmarkElement} from '../types/project';
import {outsideSafe} from '../engine/geometry';
import {getApi, useSnapshot} from '../store/editorStore';

export default function LayersPanel() {
  const snap = useSnapshot();
  if (!snap) return <div id="ly" />;
  const {S, ids} = snap;
  const outside = (e: BookmarkElement) => outsideSafe(e, S);
  const act = (a: string, id: string) => getApi()?.layerAction(a, id);
  const rows = [...S.els].reverse();
  return (
    <div id="ly">
      {rows.length === 0 && <p className="mt">Sem elementos.</p>}
      {rows.map((e) => {
        const on = ids.includes(e.id);
        return (
          <div key={e.id} className={on ? 'ly s' : 'ly'}>
            <input type="checkbox" checked={on} onChange={() => act('m', e.id)} aria-label="Selecionar" />
            <span onClick={() => act('s', e.id)} title={outside(e) ? 'Fora da área segura' : ''}>
              {e.g ? '▣ ' : ''}
              {e.name}
              {outside(e) ? ' ⚠' : ''}
            </span>
            <button type="button" onClick={() => act('u', e.id)} aria-label="Avançar">▲</button>
            <button type="button" onClick={() => act('d', e.id)} aria-label="Recuar">▼</button>
            <button type="button" onClick={() => act('h', e.id)} aria-label="Ocultar">{e.hide ? '◌' : '●'}</button>
            <button type="button" onClick={() => act('l', e.id)} aria-label="Bloquear">{e.lock ? '🔒' : '🔓'}</button>
            <button type="button" onClick={() => act('c', e.id)} aria-label="Duplicar">⧉</button>
            <button type="button" onClick={() => act('x', e.id)} aria-label="Excluir">✕</button>
          </div>
        );
      })}
    </div>
  );
}
