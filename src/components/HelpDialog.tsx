import {useEffect, useRef} from 'react';
import {closeDialog, useDialog} from '../store/uiStore';

export default function HelpDialog() {
  const open = useDialog() === 'help';
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} id="hp" onClose={closeDialog}>
      <form method="dialog">
        <h2>Ajuda</h2>
        <h3>Atalhos</h3>
        <ul>
          <li><b>Ctrl+Z / Ctrl+Y</b>: desfazer / refazer</li>
          <li><b>Ctrl+C / V / D</b>: copiar, colar, duplicar</li>
          <li><b>Ctrl+G</b>: agrupar; <b>Ctrl+Shift+G</b>: desagrupar</li>
          <li><b>Delete</b>: excluir; <b>Ctrl+S</b>: salvar agora</li>
          <li><b>Shift/Ctrl + clique</b>: selecionar vários itens</li>
          <li><b>Duplo clique</b> em um texto: editar o conteúdo</li>
        </ul>
        <h3>Dicas</h3>
        <ul>
          <li>Arraste a partir das réguas para criar guias; arraste de volta para a régua para removê-las.</li>
          <li>Ao arrastar, linhas rosa mostram o alinhamento com bordas, centros, margens, guias e outros itens.</li>
          <li>As margens internas são independentes por lado e das margens da folha A4.</li>
          <li>PDF e SVG são vetoriais. O DOCX leva a arte como imagem de alta resolução (sem texto editável).</li>
          <li>"Converter texto em curvas" deixa o texto independente da fonte.</li>
        </ul>
        <p className="mt">Tudo fica neste dispositivo: nada é enviado a servidores.</p>
        <p className="mt">
          Créditos: <a href="https://eliseuangelos.github.io" target="_blank" rel="noopener">eliseuangelos.github.io</a>
        </p>
        <button value="x">Fechar</button>
      </form>
    </dialog>
  );
}
