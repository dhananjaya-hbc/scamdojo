import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1>ScamDojo</h1>
      <p>Practise on fake scams. Spot the real ones.</p>
    </main>
  </StrictMode>,
);
