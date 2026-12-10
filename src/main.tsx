import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/bricolage-grotesque/700.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import '@fontsource/figtree/800.css';
import './styles/theme.css';
import './styles/app.css';
import { App } from './App';
import { ErrorBoundary } from '@/components/crash/ErrorBoundary';
import { createLocalStorageAdapter } from '@/lib/deviceSettings';

// A refresh starts at the top of the page, where the hand's controls are, not wherever you had scrolled to
window.history.scrollRestoration = 'manual';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <App storage={createLocalStorageAdapter()} />
    </ErrorBoundary>
  </StrictMode>,
);
