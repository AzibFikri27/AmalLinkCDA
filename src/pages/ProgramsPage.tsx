import { useCallback, useEffect, useState } from 'react';
import type { Program } from '../types/program';
import { fetchActivePrograms } from '../services/programService';
import { ProgramCard, isProgramCompleted } from '../components/ProgramCard';

export function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPrograms = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchActivePrograms()
      .then(setPrograms)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load programs. Please check your network and try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadPrograms(); }, [loadPrograms]);

  const openPrograms = programs.filter((program) => !isProgramCompleted(program));
  const completedPrograms = programs.filter(isProgramCompleted);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="max-w-3xl border-b border-paper-edge pb-8">
        <h1 className="text-display text-burgundy-deep">Community programs</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">Review community initiatives, workshops, and opportunities. Register for programs that are still open; completed programs are shown for reference.</p>
      </header>

      <div className="mt-8">
        {loading && (
          <div aria-live="polite" className="rounded-card border border-paper-edge bg-paper-deep px-6 py-14 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-[3px] border-burgundy border-r-transparent motion-reduce:animate-none" role="status"><span className="sr-only">Loading programs...</span></div>
            <p className="mt-4 font-medium text-ink-soft">Retrieving open programs...</p>
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="rounded-card border border-burgundy/30 bg-burgundy-wash p-6 sm:p-8">
            <h2 className="text-xl text-burgundy-deep">Unable to display programs</h2>
            <p className="mt-2 break-words text-burgundy-deep">{error}</p>
            <button type="button" onClick={loadPrograms} className="mt-5 min-h-11 rounded-control bg-burgundy px-5 py-2 font-semibold text-white transition-colors hover:bg-burgundy-deep">Retry loading</button>
          </div>
        )}

        {!loading && !error && programs.length === 0 && (
          <div className="rounded-card border border-paper-edge bg-paper-deep px-6 py-14 text-center">
            <h2 className="text-xl text-ink">No programs to display right now</h2>
            <p className="mx-auto mt-3 max-w-lg text-ink-soft">There are currently no programs available. New opportunities will appear here when they become available.</p>
            <button type="button" onClick={loadPrograms} className="mt-6 min-h-11 rounded-control border border-burgundy px-5 py-2 font-semibold text-burgundy transition-colors hover:bg-burgundy-wash">Refresh list</button>
          </div>
        )}

        {!loading && !error && openPrograms.length > 0 && (
          <section aria-labelledby="open-programs-heading">
            <h2 id="open-programs-heading" className="text-section text-burgundy-deep">Open for registration</h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {openPrograms.map((program) => (
                <ProgramCard key={program.id} program={program} titleAs="h3" registerTo={`/programs/${program.id}/register`} />
              ))}
            </div>
          </section>
        )}

        {!loading && !error && openPrograms.length === 0 && completedPrograms.length > 0 && (
          <div className="rounded-card border border-paper-edge bg-paper-deep px-6 py-8 text-center">
            <h2 className="text-xl text-ink">No programs open for registration right now</h2>
            <p className="mx-auto mt-2 max-w-lg text-ink-soft">New opportunities will appear here when they become available. Past programs are listed below.</p>
          </div>
        )}

        {!loading && !error && completedPrograms.length > 0 && (
          <section aria-labelledby="completed-programs-heading" className={openPrograms.length > 0 ? 'mt-14 border-t border-paper-edge pt-10' : 'mt-8'}>
            <h2 id="completed-programs-heading" className="text-section text-burgundy-deep">Completed programs</h2>
            <p className="mt-2 text-ink-soft">These programs have finished. Registration is closed.</p>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {completedPrograms.map((program) => (
                <ProgramCard key={program.id} program={program} titleAs="h3" />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
