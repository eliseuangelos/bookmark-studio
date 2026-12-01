import {useEffect, useState} from 'react';
import {hx} from '../lib/color';
import {PRESET_COLORS, projectColors} from '../lib/palette';
import {getApi, useSnapshot} from '../store/editorStore';
import {showToast} from '../store/uiStore';

interface Props {
  k: string;
  value: string;
  set: (k: string, v: string) => void;
}

/** Seletor de cor + campo hex editável + botão que copia o valor. */
export default function ColorField({k, value, set}: Props) {
  const [c, setC] = useState(value.toLowerCase());
  const [t, setT] = useState(value.toLowerCase());
  useEffect(() => {
    // acompanha mudanças externas (desfazer, novo projeto...)
    if (value.toLowerCase() !== c) {
      setC(value.toLowerCase());
      setT(value.toLowerCase());
    }
  }, [value]);
  const snap = useSnapshot();
  const swatches = [...new Set([...(snap ? projectColors(snap.S).slice(0, 8) : []), ...PRESET_COLORS.map((x) => x.toLowerCase())])];
  const pick = (x: string) => { setC(x); setT(x); set(k, x); getApi()?.endEdit(); };
  const end = () => getApi()?.endEdit();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(c);
    } catch {
      const x = document.createElement('textarea');
      x.value = c;
      document.body.append(x);
      x.select();
      try {
        document.execCommand('copy');
      } catch {
        /* sem suporte */
      }
      x.remove();
    }
    showToast(`Cor ${c} copiada`);
  };
  return (
    <>
    <span className="cr">
      <input type="color" value={c} onBlur={end} onChange={(e) => { const v = e.target.value; setC(v); setT(v); set(k, v); }} />
      <input className="mono" value={t} maxLength={7} aria-label="Valor hex" onBlur={end}
        onChange={(e) => { const v = e.target.value; setT(v); const h = hx(v); if (h) { setC(h); set(k, h); } }} />
      <button type="button" aria-label="Copiar cor" onClick={() => void copy()}>⧉</button>
    </span>
    <span className="pal">
      {swatches.map((x) => (
        <button key={x} type="button" className="chip" aria-label={`Usar ${x}`} title={x} style={{background: x}} onClick={() => pick(x)} />
      ))}
    </span>
    </>
  );
}
