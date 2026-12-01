import {useState} from 'react';
import type {ReactNode} from 'react';
import AddPanel from './AddPanel';
import DocumentPanel from './DocumentPanel';
import LayersPanel from './LayersPanel';
import PropertiesPanel from './PropertiesPanel';

interface SectionProps {
  title: string;
  openOnMobile?: boolean;
  children: ReactNode;
}

/** Seção recolhível; no celular, só as marcadas como `openOnMobile` começam abertas. */
function Section({title, openOnMobile = true, children}: SectionProps) {
  const [open] = useState(() => openOnMobile || !window.matchMedia('(max-width: 760px)').matches);
  return (
    <details className="sec" open={open}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}

export default function Sidebar() {
  return (
    <aside>
      <Section title="Adicionar" openOnMobile={false}>
        <AddPanel />
      </Section>
      <Section title="Documento" openOnMobile={false}>
        <DocumentPanel />
      </Section>
      <Section title="Propriedades">
        <PropertiesPanel />
      </Section>
      <Section title="Camadas">
        <LayersPanel />
      </Section>
      <p className="mt">Tudo fica neste dispositivo (IndexedDB). Nenhuma imagem é enviada.</p>
      <p className="mt">
        Créditos: <a href="https://eliseuangelos.github.io" target="_blank" rel="noopener">eliseuangelos.github.io</a>
      </p>
    </aside>
  );
}
