import {useRef} from 'react';
import {toggleTheme} from '../lib/theme';
import {getApi, useSnapshot} from '../store/editorStore';
import {openDialog, togglePanel, useToast} from '../store/uiStore';

export default function Header() {
  const snap = useSnapshot();
  const msg = useToast();
  const file = useRef<HTMLInputElement>(null);
  const api = () => getApi();
  return (
    <header>
      <h1>BOOKMARK STUDIO</h1>
      <button onClick={() => api()?.newProject()}>Novo</button>
      <button onClick={() => openDialog('projects')}>Projetos</button>
      <button onClick={() => file.current?.click()}>Abrir</button>
      <input ref={file} type="file" accept=".json" hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) api()?.openJson(f); }} />
      <button onClick={() => api()?.saveJson()}>Salvar JSON</button>
      <button aria-label="Desfazer" disabled={!snap?.canUndo} onClick={() => api()?.undo()}>↶</button>
      <button aria-label="Refazer" disabled={!snap?.canRedo} onClick={() => api()?.redo()}>↷</button>
      <button aria-label="Reduzir" onClick={() => api()?.zoom('out')}>−</button>
      <span id="zl">{snap ? Math.round((snap.zoom / 3.7795) * 100) + '%' : ''}</span>
      <button aria-label="Ampliar" onClick={() => api()?.zoom('in')}>+</button>
      <button onClick={() => api()?.zoom('fit')}>Ajustar</button>
      <button onClick={() => api()?.zoom('width')}>Largura</button>
      <button onClick={() => api()?.zoom('one')}>100%</button>
      <button onClick={() => api()?.exportSvg()}>SVG</button>
      <button onClick={() => void api()?.exportDocx()}>DOCX</button>
      <button onClick={() => void api()?.exportPdf(false)}>PDF</button>
      <button className="p" onClick={() => openDialog('impose')}>A4 / PDF</button>
      <button onClick={() => openDialog('help')}>Ajuda</button>
      <button aria-label="Alternar tema" onClick={toggleTheme}>◐</button>
      <button className="toggle-painel" onClick={togglePanel}>Painéis</button>
      <span id="st" className="mt" role="status">{msg}</span>
    </header>
  );
}
