import { useEffect, useState } from 'react';

const SPLASH_CAP_MS = 2500;

// Cold-load gate: the splash lifts once React has painted and the programs
// prefetch has settled, or when the 2.5s cap fires, whichever comes first.
// `ready` is one-way: once the app is ready it never drops back to false.
export function useBootstrapReady(prefetched: Promise<unknown> | null): boolean {
  const [paintDone, setPaintDone] = useState(false);
  const [prefetchSettled, setPrefetchSettled] = useState(prefetched === null);
  const [timedOut, setTimedOut] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPaintDone(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (prefetched === null) return;
    let active = true;
    prefetched.then(
      () => { if (active) setPrefetchSettled(true); },
      () => { if (active) setPrefetchSettled(true); },
    );
    return () => { active = false; };
  }, [prefetched]);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), SPLASH_CAP_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (paintDone && (prefetchSettled || timedOut)) setReady(true);
  }, [paintDone, prefetchSettled, timedOut]);

  return ready;
}
