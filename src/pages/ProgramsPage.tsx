import { useCallback, useEffect, useState } from 'react';
import type { Program } from '../types/program';
import { fetchActivePrograms } from '../services/programService';
import { ProgramCard } from '../components/ProgramCard';
import { RegistrationModal } from '../components/RegistrationModal';

export function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);

  const loadPrograms = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchActivePrograms()
      .then(setPrograms)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load programs. Please check your network and try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadPrograms(); }, [loadPrograms]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="max-w-3xl border-b border-paper-edge pb-8">
        <h1 className="text-display text-burgundy-deep">Programs open for participation</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">Review community initiatives, workshops, and opportunities, then register for the program that interests you.</p>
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
            <h2 className="text-xl text-ink">No active programs right now</h2>
            <p className="mx-auto mt-3 max-w-lg text-ink-soft">There are currently no programs open for registration. New opportunities will appear here when they become available.</p>
            <button type="button" onClick={loadPrograms} className="mt-6 min-h-11 rounded-control border border-burgundy px-5 py-2 font-semibold text-burgundy transition-colors hover:bg-burgundy-wash">Refresh list</button>
          </div>
        )}

        {!loading && !error && programs.length > 0 && (
          <section aria-label="Available programs" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {programs.map((program) => (
              <ProgramCard key={program.id} program={program} titleAs="h2" onRegister={() => setSelectedProgram(program)} />
            ))}
          </section>
        )}
      </div>

      <RegistrationModal program={selectedProgram} isOpen={selectedProgram !== null} onClose={() => setSelectedProgram(null)} />
    </div>
  );
}
