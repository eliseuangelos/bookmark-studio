import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/motion.css';
import './styles/print.css';
import App from './App';
import {injectFonts} from './lib/fonts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

injectFonts();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => undefined);
