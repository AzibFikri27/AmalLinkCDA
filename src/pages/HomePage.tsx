import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CtaCardList } from '../components/CtaCardList';
import { NetworkMark } from '../components/NetworkMark';
import { ProgramCard, isProgramCompleted } from '../components/ProgramCard';
import { ctaItems } from '../data/ctaItems';
import type { Program } from '../types/program';
import { fetchActivePrograms, formatEventDate } from '../services/programService';

interface HomePageProps {
  initialPrograms?: Program[] | null;
  initialError?: string | null;
}

export function HomePage({ initialPrograms = null, initialError = null }: HomePageProps = {}) {
  const [activePrograms, setActivePrograms] = useState<Program[]>(initialPrograms ?? []);
  const [loading, setLoading] = useState(initialPrograms === null && initialError === null);
  const [error, setError] = useState<string | null>(initialError);
  const isMounted = useRef(true);
  const heroRef = useRef<HTMLElement>(null);
  const hasSeeded = useRef(initialPrograms !== null || initialError !== null);
  const heroSettled = useRef(false);

  const loadPrograms = useCallback(async () => {
    hasSeeded.current = false;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchActivePrograms();
      if (isMounted.current) setActivePrograms(data);
    } catch (err) {
      if (isMounted.current) setError(err instanceof Error ? err.message : 'Programs could not be loaded. Please try again.');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    if (!hasSeeded.current) loadPrograms();
    return () => { isMounted.current = false; };
  }, [loadPrograms]);

  // Hero settle plays once, when the splash leaves the DOM after a cold load.
  // The mount frame is skipped because the splash is still in the tree then.
  // Guarded by a ref so retries, StrictMode re-mounts and later renders do not
  // re-animate the hero. Skipped under reduced motion: the global CSS rule
  // cannot reach WAAPI.
  const settleHero = useCallback(() => {
    if (heroSettled.current) return;
    if (document.querySelector('[role="status"][data-visible]')) return;
    const hero = heroRef.current;
    if (!hero) return;
    heroSettled.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    hero.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 200, easing: 'ease-out' },
    );
  }, []);

  useEffect(() => {
    let frame = 0;
    const observer = new MutationObserver((records) => {
      const splashLeft = records.some((record) =>
        Array.from(record.removedNodes).some((node) =>
          node instanceof HTMLElement && node.matches('[role="status"][data-visible]'),
        ),
      );
      if (splashLeft) frame = requestAnimationFrame(settleHero);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [settleHero]);

  // Only programs still open may be the hero or carry a Register CTA.
  const openPrograms = activePrograms.filter((program) => !isProgramCompleted(program));
  const completedPrograms = activePrograms.length - openPrograms.length;
  const [featured, ...rest] = openPrograms;
  const featuredDate = featured ? formatEventDate(featured.eventDate) : null;
  const showHeroLabel = loading || error !== null || Boolean(featured);

  return (
    <>
      <section aria-labelledby="home-heading" className="border-b border-paper-edge bg-paper">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="order-last lg:order-first">
            <h1 id="home-heading" className="max-w-3xl text-display text-burgundy-deep">
              Find and join community programs near you.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-ink-soft">
              AmalLink connects you to community programs and activities that are open for registration. Browse what is available and sign up for the one that fits you.
            </p>
            <Link to="/programs" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-control bg-burgundy px-6 py-3 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep">
              Browse open programs
            </Link>
          </div>

          <div className="order-first min-w-0 lg:order-last">
            {showHeroLabel && (
              <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-accent">
                <NetworkMark />
                <span>Next session</span>
              </p>
            )}

            <div className="mt-3 rounded-frame text-ink">
              {loading && (
                <div aria-live="polite" className="flex min-h-64 flex-col justify-center rounded-frame border border-paper-edge bg-paper-deep px-6 py-12 text-center">
                  <span className="mx-auto block h-7 w-7 animate-spin rounded-full border-[3px] border-burgundy border-r-transparent motion-reduce:animate-none" role="status"><span className="sr-only">Loading open programs...</span></span>
                  <p className="mt-4 font-medium text-ink-soft">Loading open programs...</p>
                </div>
              )}

              {!loading && error && (
                <div role="alert" className="rounded-frame border border-burgundy/30 bg-burgundy-wash p-6 shadow-elevated">
                  <h2 className="text-xl text-burgundy-deep">Programs could not be loaded</h2>
                  <p className="mt-2 break-words text-sm text-burgundy-deep">{error}</p>
                  <button type="button" onClick={loadPrograms} className="mt-5 min-h-11 rounded-control bg-burgundy px-5 py-2 font-semibold text-white transition-colors hover:bg-burgundy-deep">Try again</button>
                </div>
              )}

              {!loading && !error && featured && (
                <article ref={heroRef} className="overflow-hidden rounded-frame border border-paper-edge bg-paper-deep shadow-elevated">
                  {featured.imageDataUrl && (
                    <div className="aspect-[16/9] overflow-hidden bg-white">
                      <img src={featured.imageDataUrl} alt={featured.title} width="1000" height="563" loading="eager" fetchPriority="high" className="h-full w-full object-contain" />
                    </div>
                  )}
                  <div className="p-6 sm:p-7">
                    <h2 className="break-words text-[1.5rem] leading-snug text-ink sm:text-[1.75rem]">{featured.title}</h2>
                    <span aria-hidden="true" className="mt-3 block h-px w-14 bg-accent" />
                    <dl className="mt-4 space-y-1.5 text-sm text-ink-soft">
                      {featuredDate && <div><dt className="inline text-[0.8125rem] font-semibold text-ink-mute">Next session: </dt><dd className="inline break-words">{featuredDate}</dd></div>}
                      {featured.venueName && <div><dt className="inline text-[0.8125rem] font-semibold text-ink-mute">Venue: </dt><dd className="inline break-words">{featured.venueName}{featured.venueAddress ? `, ${featured.venueAddress}` : ''}</dd></div>}
                    </dl>
                    <Link to={`/programs/${featured.id}/register`} className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-control bg-burgundy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep">
                      Register for this program
                    </Link>
                  </div>
                </article>
              )}

              {!loading && !error && !featured && (
                <div className="rounded-frame border border-paper-edge bg-paper-deep px-6 py-12 text-center shadow-elevated">
                  <h2 className="text-xl text-ink">No programs are open right now</h2>
                  <p className="mx-auto mt-2 max-w-lg text-ink-soft">{completedPrograms > 0 ? 'Past programs are still listed on the full programs page.' : 'Check the full programs page for the latest availability or refresh the list later.'}</p>
                  <Link to="/programs" className="mt-6 inline-flex min-h-11 items-center rounded-control border border-burgundy px-5 py-2 font-semibold text-burgundy transition-colors hover:bg-burgundy-wash">Check program availability</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <section aria-labelledby="active-programs-heading">
          <div className="mb-7 flex flex-col gap-4 border-b border-paper-edge pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="active-programs-heading" className="text-section text-burgundy-deep">Open programs</h2>
              <p className="mt-2 text-ink-soft">Current opportunities accepting participant registrations.</p>
            </div>
            <Link to="/programs" className="inline-flex min-h-11 shrink-0 items-center rounded-control text-sm font-semibold text-burgundy hover:underline">View all programs</Link>
          </div>

          {loading && (
            <div className="rounded-card border border-paper-edge bg-paper-deep px-6 py-12 text-center" role="status">
              <span className="mx-auto block h-7 w-7 animate-spin rounded-full border-[3px] border-burgundy border-r-transparent motion-reduce:animate-none" aria-hidden="true" />
              <p className="mt-4 font-medium text-ink-soft">Loading open programs...</p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-card border border-burgundy/30 bg-burgundy-wash p-6" role="alert">
              <h3 className="text-lg text-burgundy-deep">Programs could not be loaded</h3>
              <p className="mt-2 break-words text-sm text-burgundy-deep">{error}</p>
              <button type="button" onClick={loadPrograms} className="mt-5 min-h-11 rounded-control bg-burgundy px-5 py-2 font-semibold text-white transition-colors hover:bg-burgundy-deep">Try again</button>
            </div>
          )}

          {!loading && !error && activePrograms.length === 0 && (
            <div className="rounded-card border border-paper-edge bg-paper-deep px-6 py-12 text-center">
              <h3 className="text-xl text-ink">No programs are open right now</h3>
              <p className="mx-auto mt-2 max-w-lg text-ink-soft">Check the full programs page for the latest availability or refresh the list later.</p>
              <Link to="/programs" className="mt-6 inline-flex min-h-11 items-center rounded-control border border-burgundy px-5 py-2 font-semibold text-burgundy transition-colors hover:bg-burgundy-wash">Check program availability</Link>
            </div>
          )}

          {!loading && !error && rest.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {rest.map((program) => <ProgramCard key={program.id} program={program} titleAs="h3" registerTo={`/programs/${program.id}/register`} />)}
            </div>
          )}
        </section>

        <section aria-labelledby="explore-heading" className="mt-16 sm:mt-20">
          <h2 id="explore-heading" className="text-section text-burgundy-deep">More from AmalLink</h2>
          <p className="mt-2 text-ink-soft">Browse the complete program list or visit the news page.</p>
          <div className="mt-7"><CtaCardList items={ctaItems} /></div>
        </section>
      </div>
    </>
  );
}
