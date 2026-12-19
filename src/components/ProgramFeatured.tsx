import { Link } from 'react-router-dom';
import type { Program } from '../types/program';
import { formatEventDate } from '../services/programService';
import { getMaterialsDriveUrl, isProgramCompleted } from './ProgramCard';
import { ThreeNodeMotif } from './ThreeNodeMotif';
import { useImageReveal } from './useImageReveal';

interface ProgramFeaturedProps {
  program: Program;
  titleAs?: 'h2' | 'h3';
  registerTo?: string;
  priority?: boolean;
  // hero: the Home full-bleed image-led block. It draws the headline and CTA
  // itself; a heroImageDataUrl renders as the section backdrop, not a card
  // banner. card: the focal card on the Programs page, image on top.
  variant?: 'hero' | 'card';
}

// Long notes are cut at a sentence-ish boundary with a details link; the
// program page is the register route, so that is where the link goes.
const NOTES_LIMIT = 260;

function truncateNotes(text: string): { body: string; truncated: boolean } {
  if (text.length <= NOTES_LIMIT) return { body: text, truncated: false };
  const cut = text.slice(0, NOTES_LIMIT);
  const lastSpace = cut.lastIndexOf(' ');
  return { body: `${cut.slice(0, lastSpace > 0 ? lastSpace : NOTES_LIMIT)}...`, truncated: true };
}

// The one large card on a page: Home hero, and the first open program on the
// Programs page. Three image states, best first:
// 1. heroImageDataUrl: a 16:9 cover, safe to crop, zooms 1.03 on pointer hover.
// 2. imageDataUrl: a poster, so object-contain inside a paper-deep panel; it
//    never zooms because cropping poster text is not acceptable.
// 3. neither: the motif panel, so there is no blank box.
export function ProgramFeatured({ program, titleAs: Title = 'h2', registerTo, priority = false, variant = 'card' }: ProgramFeaturedProps) {
  const completed = isProgramCompleted(program);
  const formattedDate = formatEventDate(program.eventDate);
  const driveUrl = completed ? getMaterialsDriveUrl(program) : null;
  const images = useImageReveal();
  const notes = program.notes ? truncateNotes(program.notes) : null;
  const heroImage = program.heroImageDataUrl;
  const posterImage = !heroImage ? program.imageDataUrl : undefined;
  const imgLoading = priority ? 'eager' : 'lazy';

  const statusChip = completed ? (
    <p className="meta inline-flex items-center rounded-control bg-paper-edge px-2.5 py-1 text-ink-soft">Completed</p>
  ) : (
    <p className="meta inline-flex items-center rounded-control bg-accent-wash px-2.5 py-1 text-accent">Registration open</p>
  );

  // Buttons take the shared system's shape; `w-full` only where the card CTA
  // owns a full row. The hero's secondary link stays a quiet text link beside
  // the primary button so the featured card keeps a single fill.
  const cta = (classes: string) => {
    if (driveUrl) return <a href={driveUrl} target="_blank" rel="noopener noreferrer" className={`${classes} w-full`}>Open Drive folder</a>;
    if (completed) return <p className="inline-flex min-h-11 w-full items-center justify-center rounded-control border border-paper-edge bg-paper px-5 py-2.5 text-sm font-semibold text-ink-mute">Registration closed</p>;
    if (registerTo) return <Link to={registerTo} className={`${classes} w-full`}>Register for this program</Link>;
    return <Link to="/programs" className="btn-secondary w-full text-sm">View all programs</Link>;
  };

  if (variant === 'hero') {
    // The image is the full-bleed backdrop and the left type scale is capped by
    // the scrim, so the headline lands in the opaque half at every width.
    const heroCtaClass = registerTo && !completed && !driveUrl ? 'btn-on-dark' : 'btn-primary';
    const head = (
      <>
        <p className="meta flex items-center gap-2 text-on-dark-soft">
          <ThreeNodeMotif variant="mark" />
          <span>Next session</span>
        </p>
        <h2 className="mt-3 break-words text-title text-on-dark">{program.title}</h2>
        {(formattedDate || program.venueName) && (
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-on-dark-soft">
            {formattedDate && <div><dt className="meta text-on-dark">Next session</dt><dd className="mt-0.5 break-words">{formattedDate}</dd></div>}
            {program.venueName && <div><dt className="meta text-on-dark">Venue</dt><dd className="mt-0.5 break-words">{program.venueName}{program.venueAddress ? `, ${program.venueAddress}` : ''}</dd></div>}
          </dl>
        )}
        <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          {cta(heroCtaClass)}
          {registerTo && <Link to={registerTo} className="inline-flex min-h-11 items-center text-sm font-semibold text-on-dark underline decoration-on-dark/40 decoration-2 underline-offset-4 hover:decoration-on-dark">Read the full program</Link>}
        </div>
      </>
    );

    if (heroImage) {
      return (
        <article className="relative isolate min-h-[22rem] overflow-hidden rounded-frame bg-burgundy-deep shadow-elevated sm:min-h-[26rem]">
          <img
            ref={images.bind}
            src={heroImage}
            alt={program.title}
            width="1600"
            height="900"
            fetchPriority="high"
            onLoad={images.onLoad}
            className={`absolute inset-0 h-full w-full object-cover ${images.imgClassName}`}
          />
          <div aria-hidden="true" className="hero-scrim absolute inset-0" />
          <div className="relative flex min-h-[22rem] flex-col justify-center px-6 py-10 sm:min-h-[26rem] sm:px-10 lg:px-14">
            <div className="max-w-xl">{head}</div>
          </div>
        </article>
      );
    }

    return (
      <article className="is-lift overflow-hidden rounded-frame border border-paper-edge bg-paper-deep shadow-elevated hover:border-burgundy/40 focus-within:border-burgundy/40">
        {posterImage ? (
          <div className="bg-paper-deep">
            <img
              ref={images.bind}
              src={posterImage}
              alt={program.title}
              width="1000"
              height="563"
              fetchPriority="high"
              onLoad={images.onLoad}
              className={`aspect-[4/3] w-full object-contain lg:aspect-[16/9] ${images.imgClassName}`}
            />
          </div>
        ) : (
          <div className="relative overflow-hidden bg-paper-soft px-6 py-10 sm:px-8" aria-hidden="true">
            <ThreeNodeMotif variant="backdrop" size={220} className="pointer-events-none absolute -right-6 -top-6 text-burgundy/15" />
          </div>
        )}
        <div className="p-6 sm:p-8">
          {statusChip}
          <Title className="mt-3 break-words text-title text-ink">{program.title}</Title>
          {formattedDate && <p className="meta mt-2 text-ink-soft">{formattedDate}{program.venueName ? ` / ${program.venueName}` : ''}</p>}
          <div className="mt-6">{cta('btn-primary')}</div>
        </div>
      </article>
    );
  }

  const meta = (
    <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-ink-soft">
      {formattedDate && <div><dt className="meta text-ink-mute">Next session</dt><dd className="mt-0.5 break-words">{formattedDate}</dd></div>}
      {program.venueName && <div><dt className="meta text-ink-mute">Venue</dt><dd className="mt-0.5 break-words">{program.venueName}{program.venueAddress ? `, ${program.venueAddress}` : ''}</dd></div>}
    </dl>
  );

  return (
    <article className="is-lift overflow-hidden rounded-frame border border-paper-edge bg-paper-deep shadow-elevated hover:border-burgundy/40 focus-within:border-burgundy/40">
      {heroImage && (
        <div className={`zoom-frame ${images.loaded ? 'is-ready' : ''}`}>
          <img
            ref={images.bind}
            src={heroImage}
            alt={program.title}
            width="1000"
            height="563"
            loading={imgLoading}
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={images.onLoad}
            className={`aspect-[16/9] w-full object-cover ${images.imgClassName}`}
          />
        </div>
      )}

      {posterImage && (
        <div className="bg-paper-deep">
          <img
            ref={images.bind}
            src={posterImage}
            alt={program.title}
            width="1000"
            height="750"
            loading={imgLoading}
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={images.onLoad}
            className={`aspect-[4/3] w-full object-contain lg:aspect-[16/9] ${images.imgClassName}`}
          />
        </div>
      )}

      {!heroImage && !posterImage && (
        <div className="relative overflow-hidden bg-paper-soft px-6 py-10 sm:px-8" aria-hidden="true">
          <ThreeNodeMotif variant="backdrop" size={220} className="pointer-events-none absolute -right-6 -top-6 text-burgundy/15" />
        </div>
      )}

      <div className="p-6 sm:p-7">
        {statusChip}
        <Title className="mt-3 break-words text-title text-ink">{program.title}</Title>
        {meta}
        {notes && (
          <div className="mt-5 border-t border-paper-edge pt-4">
            <h4 className="meta text-ink-mute">Program notes</h4>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink-soft">{notes.body}</p>
            {notes.truncated && registerTo && (
              <Link to={registerTo} className="btn-quiet mt-2 text-sm">View details</Link>
            )}
          </div>
        )}
        <div className="mt-6">{cta('btn-primary')}</div>
      </div>
    </article>
  );
}
