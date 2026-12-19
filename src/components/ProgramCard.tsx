import { Link } from 'react-router-dom';
import type { Program } from '../types/program';
import { formatEventDate } from '../services/programService';
import { useImageReveal } from './useImageReveal';

interface ProgramCardProps {
  program: Program;
  titleAs?: 'h2' | 'h3';
  priority?: boolean;
  registerTo?: string;
  // full: the richer card (image, chip, title, date, notes, CTA). compact: a
  // catalogue tile (image, title, one meta line, one CTA). The current Programs
  // grid uses compact only; full is the component's default surface kept for a
  // future full-width caller.
  density?: 'full' | 'compact';
}

export function isProgramCompleted(program: Program): boolean {
  return (program.status || '').toLowerCase() === 'completed';
}

// Same validation the admin form uses before saving a Drive link.
const EXTERNAL_URL = /^https:\/\/[^\s]+\.[^\s]+$/i;

export function getMaterialsDriveUrl(program: Program): string | null {
  const url = (program.materialsDriveUrl || '').trim();
  return EXTERNAL_URL.test(url) ? url : null;
}

// Image-led tile in the open-programs grid. A 16:9 cover when a hero image
// exists (safe to crop, so it zooms on pointer hover); otherwise the poster is
// contained inside a paper-deep tile and does not zoom. Notes are cut to two
// lines here so tiles in a row keep a steady rhythm; the full notes live on
// the featured card and the register page. Completed programs cannot be
// registered for; a Drive folder opens instead.
export function ProgramCard({ program, titleAs: Title = 'h3', priority = false, registerTo, density = 'full' }: ProgramCardProps) {
  const formattedDate = formatEventDate(program.eventDate);
  const completed = isProgramCompleted(program);
  const driveUrl = completed ? getMaterialsDriveUrl(program) : null;
  const images = useImageReveal();
  const heroImage = program.heroImageDataUrl;
  const posterImage = !heroImage ? program.imageDataUrl : undefined;
  const imgLoading = priority ? 'eager' : 'lazy';
  const compact = density === 'compact';

  const metaLine = [formattedDate, program.venueName].filter(Boolean).join(' / ');

  const statusChip = completed ? (
    <p className="meta inline-flex items-center rounded-control bg-paper-edge px-2.5 py-1 text-ink-soft">Completed</p>
  ) : (
    <p className="meta inline-flex items-center rounded-control bg-accent-wash px-2.5 py-1 text-accent">Registration open</p>
  );

  const cta = driveUrl ? (
    <a href={driveUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-auto w-full text-sm">Open Drive folder</a>
  ) : completed ? (
    <p className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-control border border-paper-edge bg-paper px-4 py-2.5 text-sm font-semibold text-ink-mute">Registration closed</p>
  ) : registerTo ? (
    <Link to={registerTo} className="btn-primary mt-auto w-full text-sm">Register</Link>
  ) : (
    <Link to="/programs" className="btn-secondary mt-auto w-full text-sm">View all programs</Link>
  );

  return (
    <article className="is-lift flex min-w-0 flex-col overflow-hidden rounded-card border border-paper-edge bg-paper-deep hover:border-burgundy/40 focus-within:border-burgundy/40">
      {heroImage && (
        // The aspect box lives on the wrapper, not the <img>: an overflow-hidden
        // zoom frame around a bare image collapses to zero height if the asset
        // is missing, and the card would jump when it fails to paint.
        <div className="aspect-[16/9] bg-white">
          <div className={`zoom-frame h-full ${images.loaded ? 'is-ready' : ''}`}>
            <img
              ref={images.bind}
              src={heroImage}
              alt={program.title}
              width="1000"
              height="563"
              loading={imgLoading}
              fetchPriority={priority ? 'high' : 'auto'}
              onLoad={images.onLoad}
              className={`h-full w-full object-cover ${images.imgClassName}`}
            />
          </div>
        </div>
      )}

      {posterImage && (
        <div className="aspect-[16/9] bg-paper-deep">
          <img
            ref={images.bind}
            src={posterImage}
            alt={program.title}
            width="1000"
            height="563"
            loading={imgLoading}
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={images.onLoad}
            className={`h-full w-full object-contain ${images.imgClassName}`}
          />
        </div>
      )}

      {compact ? (
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div>
            {statusChip}
            <Title className="mt-2 break-words text-card-title text-ink">{program.title}</Title>
            {metaLine && <p className="meta mt-1.5 truncate text-ink-soft">{metaLine}</p>}
          </div>
          {cta}
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
          <div>
            {statusChip}
            <Title className="mt-3 break-words text-card-title text-ink">{program.title}</Title>
            {metaLine && <p className="mt-2 break-words text-sm text-ink-soft">{metaLine}</p>}
          </div>
          {program.notes && (
            <p className="line-clamp-2 whitespace-pre-line break-words text-sm leading-6 text-ink-soft">{program.notes}</p>
          )}
          {cta}
        </div>
      )}
    </article>
  );
}
