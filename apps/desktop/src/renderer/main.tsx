import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { applyTheme, applyStyleNonce } from '@roman-studio/ui';
import '@roman-studio/ui/styles.css';
import '@roman-studio/editor/styles.css';

import { App } from './App.tsx';
import './styles.css';

const root = document.getElementById('root');

if (root === null) {
  throw new Error('Élément racine introuvable.');
}

// Palette Royal Midnight dès le premier affichage (REQ-FUN-017.01).
applyTheme(document.documentElement);
// Feuilles de style des composants autorisées pour ce seul chargement.
applyStyleNonce(document);

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
