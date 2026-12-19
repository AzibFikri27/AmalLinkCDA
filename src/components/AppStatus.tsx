import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function AppStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  return (
    <>
      {!online && (
        <div role="status" className="border-t border-on-dark/20 bg-paper px-5 py-2.5 text-center text-sm font-medium text-ink">
          You are offline. Fresh program details and registration require an internet connection.
        </div>
      )}
      {needRefresh && (
        <div role="status" className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-card border border-burgundy bg-paper p-4 shadow-elevated sm:bottom-6">
          <p className="font-semibold text-burgundy-deep">A new version of AmalLink is available.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => updateServiceWorker(true)} className="btn-primary text-sm">Update</button>
            <button type="button" onClick={() => setNeedRefresh(false)} className="btn-secondary text-sm">Dismiss</button>
          </div>
        </div>
      )}
    </>
  );
}
