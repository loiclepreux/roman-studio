import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { PageLayoutProvider } from './contexts/PageLayoutContext';

import './styles.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error("Impossible d'initialiser Roman Studio.");
}

createRoot(root).render(
  <StrictMode>
    <PageLayoutProvider>
      <App />
    </PageLayoutProvider>
  </StrictMode>,
);
