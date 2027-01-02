import '@zero1/ui/styles.css';
import './app/admin.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setUpKeyboard } from '@zero1/ui';
import { App } from './app/App.tsx';
import { createBackend } from './backend/index.ts';

setUpKeyboard();
const backend = await createBackend();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App backend={backend} />
  </StrictMode>,
);
