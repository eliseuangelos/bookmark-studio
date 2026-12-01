import {useEffect, useRef, useState} from 'react';
import {getApi} from '../store/editorStore';
import type {SavedMeta} from '../store/editorStore';
import {closeDialog, useDialog} from '../store/uiStore';

export default function ProjectsDialog() {
  const open = useDialog() === 'projects';
  const ref = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<SavedMeta[]>([]);
  const [name, setName] = useState('Projeto');
  const [usage, setUsage] = useState('');

  const reload = async () => {
    setList((await getApi()?.projects.list()) ?? []);
    try {
      const e = await navigator.storage.estimate();
      setUsage(`Armazenamento: ${((e.usage || 0) / 1048576).toFixed(1)} MB de ${((e.quota || 0) / 1048576).toFixed(0)} MB`);
    } catch {
      setUsage('');
    }
  };
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void reload();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const run = async (fn: () => Promise<unknown>) => {
    await fn();
    await reload();
  };
  return (
    <dialog ref={ref} id="pj" onClose={closeDialog}>
      <form method="dialog">
        <h2>Projetos</h2>
        <div style={{display: 'flex', gap: '6px'}}>
          <input value={name} aria-label="Nome do projeto" style={{flex: '1'}} onChange={(e) => setName(e.target.value)} />
          <button type="button" className="p" onClick={() => void run(async () => getApi()?.projects.save(name))}>Salvar</button>
        </div>
        <div id="pl" style={{marginTop: '8px'}}>
          {list.length === 0 && <p className="mt">Nenhum projeto salvo.</p>}
          {list.map((p) => (
            <div key={p.id} className="ly">
              <span
                onClick={async () => {
                  const n = await getApi()?.projects.open(p.id);
                  if (n != null) {
                    setName(n);
                    closeDialog();
                  }
                }}
              >
                {p.name} · {new Date(p.t).toLocaleDateString('pt-BR')}
              </span>
              <button type="button" aria-label="Duplicar" onClick={() => void run(async () => getApi()?.projects.duplicate(p.id))}>⧉</button>
              <button type="button" aria-label="Excluir" onClick={() => void run(async () => getApi()?.projects.remove(p.id))}>✕</button>
            </div>
          ))}
        </div>
        <p className="mt">{usage}</p>
        <p className="mt">Os projetos ficam somente neste dispositivo.</p>
        <button value="x">Fechar</button>
      </form>
    </dialog>
  );
}
