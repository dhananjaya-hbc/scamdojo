import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SCAMS } from './data/scams';
import { App } from './ui/App';
import { I18nProvider } from './ui/i18n';
import './ui/styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App scams={SCAMS} />
    </I18nProvider>
  </StrictMode>,
);
