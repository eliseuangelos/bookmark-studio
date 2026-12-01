import {useEffect} from 'react';
import Dialogs from './components/Dialogs';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Workspace from './components/Workspace';
import {usePanelOpen} from './store/uiStore';

export default function App() {
  const panel = usePanelOpen();
  // O controlador (estado, histórico, ponteiro, persistência) liga-se depois da primeira renderização.
  useEffect(() => {
    void import('./engine/editor').then(() => document.body.classList.add('rd'));
  }, []);
  return (
    <>
      <Header />
      <main className={panel ? undefined : 'sem-painel'}>
        <Workspace />
        <Sidebar />
      </main>
      <Dialogs />
    </>
  );
}
