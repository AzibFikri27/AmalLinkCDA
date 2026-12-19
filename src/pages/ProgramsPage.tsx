import { useCallback, useEffect, useState } from 'react';
import type { Program } from '../types/program';
import { fetchActivePrograms } from '../services/programService';
import { LoadingMotif } from '../components/LoadingMotif';
import { ProgramCard, isProgramCompleted } from '../components/ProgramCard';
import { ProgramFeatured } from '../components/ProgramFeatured';
import { ProgramRow } from '../components/ProgramRow';
import { Reveal } from '../components/Reveal';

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
  const [featured, ...otherOpen] = openPrograms;

  const showsCount = !loading && !error;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Editorial masthead: the heading and its live figure share one line over a
          hairline rule, so the page opens on content rather than a repeated
          eyebrow + title + paragraph block. The figure shows only real data. */}
      <header className="border-b border-ink/15 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h1 className="text-title text-burgundy-deep">Community programs</h1>
          {showsCount && (
            <p className="meta pb-1 text-ink-soft" aria-live="polite">
              <span className="text-lg font-semibold tabular-nums text-burgundy-deep">{openPrograms.length}</span>
              {' '}
              {openPrograms.length === 1 ? 'program accepting sign-ups' : 'programs accepting sign-ups'}
            </p>
          )}
        </div>
        <p className="measure mt-3 text-lg leading-8 text-ink-soft">Review community initiatives, workshops, and opportunities. Register for programs that are still open; completed programs are shown for reference.</p>
      </header>

      <div className="mt-8">
        {loading && <LoadingMotif message="Retrieving open programs..." className="border-none bg-paper-soft py-14" />}

        {!loading && error && (
          <div role="alert" className="rounded-card border border-burgundy/30 bg-burgundy-wash p-6 sm:p-8">
            <h2 className="text-xl text-burgundy-deep">Unable to display programs</h2>
            <p className="mt-2 break-words text-burgundy-deep">{error}</p>
            <button type="button" onClick={loadPrograms} className="btn-primary mt-5">Retry loading</button>
          </div>
        )}

        {!loading && !error && programs.length === 0 && (
          <div className="rounded-card border border-paper-edge bg-paper-deep px-6 py-14 text-center">
            <h2 className="text-xl text-ink">No programs to display right now</h2>
            <p className="mx-auto mt-3 max-w-lg text-ink-soft">There are currently no programs available. New opportunities will appear here when they become available.</p>
            <button type="button" onClick={loadPrograms} className="btn-secondary mt-6">Refresh list</button>
          </div>
        )}

        {!loading && !error && openPrograms.length > 0 && (
          <section aria-labelledby="open-programs-heading">
            <Reveal as="div" stagger>
              <h2 id="open-programs-heading" className="text-section text-burgundy-deep">Open for registration</h2>
              <ProgramFeatured program={featured} registerTo={`/programs/${featured.id}/register`} priority />
              {otherOpen.length > 0 && (
                // Two-up catalogue tiles at md: a tighter density than the featured
                // card so the grid reads as supporting entries, not a wall of equals.
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {otherOpen.map((program) => (
                    <ProgramCard key={program.id} program={program} titleAs="h3" density="compact" registerTo={`/programs/${program.id}/register`} />
                  ))}
                </div>
              )}
            </Reveal>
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
            <Reveal as="div" className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <h2 id="completed-programs-heading" className="text-section text-burgundy-deep">Completed programs</h2>
              <p className="meta pb-1 text-ink-mute">
                <span className="text-lg font-semibold tabular-nums text-ink">{completedPrograms.length}</span>
                {' '}{completedPrograms.length === 1 ? 'program finished' : 'programs finished'}
              </p>
            </Reveal>
            <Reveal as="div" className="measure mt-2 text-ink-soft">These programs have finished. Registration is closed; open a Drive folder when one is listed.</Reveal>
            {/* Completed is historical, so it reads as a records list, not tiles. */}
            <Reveal as="ul" stagger className="mt-5 flex list-none flex-col gap-3 p-0">
              {completedPrograms.map((program) => (
                <ProgramRow key={program.id} program={program} />
              ))}
            </Reveal>
          </section>
        )}
      </div>
    </div>
  );
}
