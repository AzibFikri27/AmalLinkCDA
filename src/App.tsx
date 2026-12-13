import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { ProgramsPage } from './pages/ProgramsPage';
import { RegisterPage } from './pages/RegisterPage';
import { NewsPage } from './pages/NewsPage';
import { PublicLayout } from './components/PublicLayout';
import { SplashScreen } from './components/SplashScreen';
import { useBootstrapReady } from './hooks/useBootstrapReady';
import type { Program } from './types/program';

interface InitialPrograms {
  programs: Program[] | null;
  error: string | null;
}

// Same string HomePage already shows, so a prefetch failure lands in the
// existing error card and Try again works without the splash knowing about it.
const GENERIC_ERROR = 'Programs could not be loaded. Please try again.';

export default function App({ initialProgramsPromise }: { initialProgramsPromise?: Promise<Program[] | undefined> }) {
  const prefetched = initialProgramsPromise ?? null;
  const ready = useBootstrapReady(prefetched);
  const [splashGone, setSplashGone] = useState(false);
  const [initialPrograms, setInitialPrograms] = useState<InitialPrograms>({ programs: null, error: null });

  // Resolve the module-scope prefetch once. HomePage seeds from this on its
  // first render, so a cold load skips the duplicate Firestore read.
  useEffect(() => {
    if (!prefetched) return;
    let active = true;
    prefetched.then(
      (data) => { if (active) setInitialPrograms({ programs: data ?? [], error: null }); },
      (err: unknown) => {
        if (!active) return;
        setInitialPrograms({ programs: null, error: err instanceof Error ? err.message : GENERIC_ERROR });
      },
    );
    return () => { active = false; };
  }, [prefetched]);

  return (
    <BrowserRouter>
      {!splashGone && <SplashScreen visible={!ready} onExited={() => setSplashGone(true)} />}
      <PublicLayout>
        <Routes>
          <Route path="/" element={<HomePage initialPrograms={initialPrograms.programs} initialError={initialPrograms.error} />} />
          <Route path="/programs" element={<ProgramsPage />} />
          <Route path="/programs/:programId/register" element={<RegisterPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PublicLayout>
    </BrowserRouter>
  );
}
