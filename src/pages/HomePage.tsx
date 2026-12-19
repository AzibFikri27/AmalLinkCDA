import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialLink } from '../components/EditorialLink';
import { LoadingMotif } from '../components/LoadingMotif';
import { ProgramFeatured } from '../components/ProgramFeatured';
import { ProgramRow } from '../components/ProgramRow';
import { Reveal } from '../components/Reveal';
import { ThreeNodeMotif } from '../components/ThreeNodeMotif';
import type { Program } from '../types/program';
import { fetchActivePrograms } from '../services/programService';
import { isProgramCompleted } from '../components/ProgramCard';

interface HomePageProps {
  initialPrograms?: Program[] | null;
  initialError?: string | null;
}

const heroVideo = new URL('../media/gemini_generated_video.mp4', import.meta.url).href;

export function HomePage({ initialPrograms = null, initialError = null }: HomePageProps = {}) {
  const [activePrograms, setActivePrograms] = useState<Program[]>(initialPrograms ?? []);
  const [loading, setLoading] = useState(initialPrograms === null && initialError === null);
  const [error, setError] = useState<string | null>(initialError);
  const isMounted = useRef(true);
  const heroRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasSeeded = useRef(initialPrograms !== null || initialError !== null);
  const heroSettled = useRef(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  // Decided on the first render, not in an effect: a user who skips video must
  // never see the <video> mount, or the browser would start fetching the mp4.
  const [reduceVideo] = useState(() => {
    if (typeof window === 'undefined') return true;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return prefersReduced || conn?.saveData === true;
  });

  useEffect(() => {
    if (reduceVideo) return;
    const video = videoRef.current;
    if (!video) return;
    const tryPlay = () => {
      video.muted = true;
      video.play().catch(() => {});
    };
    tryPlay();
    // Browsers suspend a backgrounded tab's autoplay; pick it back up on return.
    const onVisibility = () => {
      if (!document.hidden && video.paused) tryPlay();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [reduceVideo]);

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

  // Only programs still open may be the featured card or carry a Register CTA.
  const openPrograms = activePrograms.filter((program) => !isProgramCompleted(program));
  const [featured, ...rest] = openPrograms;

  return (
    <>
      <section aria-labelledby="home-heading" className="relative overflow-hidden surface-dark">
        {!reduceVideo && (
          <video
            ref={videoRef}
            aria-hidden="true"
            tabIndex={-1}
            muted
            loop
            playsInline
            preload="metadata"
            src={heroVideo}
            onPlaying={() => setVideoPlaying(true)}
            onError={() => setVideoPlaying(false)}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out motion-reduce:transition-none ${videoPlaying ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        <div aria-hidden="true" className="hero-scrim absolute inset-0" />
        <div className="relative mx-auto grid w-full max-w-6xl gap-8 px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-12 lg:pb-20 lg:pt-16">
          <div>
            <h1 id="home-heading" className="max-w-3xl text-display text-on-dark">Find and join community programs near you.</h1>
            <p className="measure mt-6 text-lg leading-8 text-on-dark-soft">AmalLink connects you to community programs and activities that are open for registration. Browse what is available and sign up for the one that fits you.</p>
            <Link to="/programs" className="btn-on-dark mt-8">Browse open programs</Link>
          </div>

          <div ref={heroRef} className="min-w-0">
            {loading && <LoadingMotif message="Loading open programs..." className="min-h-64" />}

            {!loading && error && (
              <div role="alert" className="rounded-frame border border-burgundy/30 bg-burgundy-wash p-6 shadow-elevated">
                <h2 className="text-xl text-burgundy-deep">Programs could not be loaded</h2>
                <p className="mt-2 break-words text-sm text-burgundy-deep">{error}</p>
                <button type="button" onClick={loadPrograms} className="btn-primary mt-5">Try again</button>
              </div>
            )}

            {!loading && !error && featured && <ProgramFeatured variant="hero" program={featured} registerTo={`/programs/${featured.id}/register`} priority />}

            {!loading && !error && !featured && (
              <div className="rounded-frame border border-on-dark/20 bg-burgundy px-6 py-12 text-center">
                <h2 className="text-xl text-on-dark">No programs are open right now</h2>
                <p className="mx-auto mt-2 max-w-lg text-on-dark-soft">New sessions will appear here once they open. Past programs stay listed on the full programs page.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        {!error && rest.length > 0 && (
          <section aria-labelledby="active-programs-heading">
            <div className="flex flex-col gap-3 border-b border-paper-edge pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="meta text-accent">{rest.length === 1 ? '1 more program open' : `${rest.length} more programs open`}</p>
                <h2 id="active-programs-heading" className="mt-1 text-title text-burgundy-deep">Also open for registration</h2>
              </div>
              <Link to="/programs" className="btn-quiet shrink-0 text-sm">View all programs</Link>
            </div>
            {/* A schedule, not a card wall: each row is a scannable line with the
                date held in a tabular column so a run of programs lines up. */}
            <Reveal as="ul" stagger className="mt-5 flex list-none flex-col gap-3 p-0">
              {rest.map((program) => (
                <ProgramRow key={program.id} program={program} registerTo={`/programs/${program.id}/register`} />
              ))}
            </Reveal>
          </section>
        )}

        {!error && (
          <section aria-labelledby="explore-heading" className="mt-16 sm:mt-24">
            <p className="meta text-accent">Every program, one place</p>
            <h2 id="explore-heading" className="mt-1 text-title text-burgundy-deep">Keep exploring</h2>
            <Reveal as="div" stagger staggerStep={80} className="mt-6 grid gap-4 lg:grid-cols-[1.6fr_1fr] lg:items-stretch">
              <EditorialLink
                variant="large"
                route="/programs"
                title="Every program in one place"
                description="Look through everything AmalLink is running, including programs that have finished and programs open for registration now."
                actionText="Browse open programs"
                count={openPrograms.length || null}
              />
              <EditorialLink
                variant="small"
                route="/news"
                title="Community news"
                description="Announcements and updates from AmalLink community initiatives."
                actionText="Read community news"
              />
            </Reveal>
          </section>
        )}

        {/* One closing band, not a second hero: the headline drops to the section
            step and only the motif and the details carry it, so it does not
            repeat the hero's composition. */}
        <Reveal as="section" aria-labelledby="join-cta-heading" className="surface-dark relative mt-16 overflow-hidden rounded-frame px-6 py-12 sm:mt-24 sm:px-10 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 lg:block">
            <ThreeNodeMotif variant="backdrop" size={520} className="absolute -right-12 top-1/2 -translate-y-1/2 text-on-dark/10" />
          </div>
          <div className="relative max-w-2xl">
            <p className="meta text-on-dark-soft">One form to join</p>
            <h2 id="join-cta-heading" className="mt-1 text-section text-on-dark">Joining takes one form</h2>
            <p className="measure mt-3 text-lg leading-8 text-on-dark-soft">Pick a program that fits you, fill in your details, and you are registered. AmalLink will show the session date and venue before you start.</p>
            <Link to="/programs" className="btn-on-dark mt-7">Browse open programs</Link>
          </div>
        </Reveal>
      </div>
    </>
  );
}
