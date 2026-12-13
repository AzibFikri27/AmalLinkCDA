import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { fetchActivePrograms } from './services/programService';
import './index.css';

// Cold-load prefetch. Started, never awaited: React renders the splash in
// parallel while Firestore answers, and App seeds HomePage with the result.
const initialProgramsPromise = fetchActivePrograms().catch(() => undefined);

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App initialProgramsPromise={initialProgramsPromise} />
    </StrictMode>,
  );
}
