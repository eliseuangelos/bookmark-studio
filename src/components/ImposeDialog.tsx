import {useEffect, useMemo, useRef, useState} from 'react';
import {describe, sheets} from '../lib/impose';
import type {ImposeOptions} from '../lib/impose';
import {getApi, useSnapshot} from '../store/editorStore';
import {closeDialog, useDialog} from '../store/uiStore';

type Field = 'm' | 'g' | 'b' | 'q';
const FIELDS: [Field, string, string][] = [
  ['m', 'Margem da folha (mm)', '0'],
  ['g', 'Espaçamento (mm)', '0'],
  ['b', 'Sangria (mm)', '0'],
  ['q', 'Quantidade total (0 = folha cheia)', '0'],
];

export default function ImposeDialog() {
  const open = useDialog() === 'impose';
  const ref = useRef<HTMLDialogElement>(null);
  const snap = useSnapshot();
  const [f, setF] = useState<Record<Field, string>>({m: '10', g: '4', b: '0', q: '0'});
  const [cm, setCm] = useState(true);
  const [cut, setCut] = useState(false);
  const opts: ImposeOptions = {m: +f.m || 0, g: +f.g || 0, b: +f.b || 0, q: +f.q || 0, cm, cut};

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const r = useMemo(() => {
    const api = getApi();
    return open && snap && api ? sheets(opts, snap.S, (b) => api.art(b)) : null;
  }, [open, snap, f, cm, cut]);

  const print = () => {
    const prt = document.getElementById('prt');
    const pgs = document.getElementById('pgs');
    if (!r || !r.out.length || !prt || !pgs) return;
    prt.innerHTML = r.out.join('');
    pgs.textContent = `@page{size:${r.p.W}mm ${r.p.H}mm;margin:0}`;
    window.print();
  };

  return (
    <dialog ref={ref} id="dg" onClose={closeDialog}>
      <form method="dialog">
        <h2>Imposição A4 · PDF</h2>
        <div className="g">
          {FIELDS.map(([k, label, min]) => (
            <label key={k}>
              {label}
              <input type="number" min={min} step={k === 'b' ? '.5' : '1'} value={f[k]} onChange={(e) => setF({...f, [k]: e.target.value})} />
            </label>
          ))}
          <label style={{flexDirection: 'row', alignItems: 'center', gap: '6px'}}>
            <input type="checkbox" checked={cm} style={{minHeight: '0', width: 'auto'}} onChange={(e) => setCm(e.target.checked)} />
            Marcas de corte
          </label>
          <label style={{flexDirection: 'row', alignItems: 'center', gap: '6px'}}>
            <input type="checkbox" checked={cut} style={{minHeight: '0', width: 'auto'}} onChange={(e) => setCut(e.target.checked)} />
            Contorno de corte
          </label>
        </div>
        <p className="mt">{r ? describe(r.p, r.out.length) : ''}</p>
        <div id="pv" dangerouslySetInnerHTML={{__html: r?.out[0] ?? ''}} />
        <div style={{display: 'flex', gap: '6px', marginTop: '8px'}}>
          <button type="button" className="p" onClick={() => void getApi()?.exportPdf(true, opts)}>Baixar PDF</button>
          <button type="button" onClick={print}>Imprimir</button>
          <button value="x">Fechar</button>
        </div>
      </form>
    </dialog>
  );
}
