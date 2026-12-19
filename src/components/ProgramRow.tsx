import { Link } from 'react-router-dom';
import type { Program } from '../types/program';
import { formatEventDate } from '../services/programService';
import { getMaterialsDriveUrl, isProgramCompleted } from './ProgramCard';
import { useImageReveal } from './useImageReveal';

interface ProgramRowProps {
  program: Program;
  registerTo?: string;
  showImage?: boolean;
}

// A scannable schedule row for the program lists: the date sits in a fixed
// tabular column on wide screens (and under the title on phones) so a run of
// programs reads as a timetable, not a card wall. One link area via a stretched
// link (the title is the accessible name), no transform, so the list never
// jumps when the pointer moves between rows. Completed rows link to their Drive
// folder when one exists and otherwise stay plain text, so a row is never a
// dead control.
export function ProgramRow({ program, registerTo, showImage = true }: ProgramRowProps) {
  const completed = isProgramCompleted(program);
  const formattedDate = formatEventDate(program.eventDate);
  const driveUrl = completed ? getMaterialsDriveUrl(program) : null;
  const images = useImageReveal();
  const imageSrc = program.heroImageDataUrl || program.imageDataUrl;
  const canRegister = !completed && Boolean(registerTo);

  const title = completed
    ? driveUrl
      ? <a href={driveUrl} target="_blank" rel="noopener noreferrer" className="rounded-control underline-offset-4 before:absolute before:inset-0 before:content-[''] group-hover:underline group-focus-visible:underline">{program.title}</a>
      : <span>{program.title}</span>
    : <Link to={registerTo ?? '/programs'} className="rounded-control underline-offset-4 before:absolute before:inset-0 before:content-[''] group-hover:underline group-focus-visible:underline">{program.title}</Link>;

  const interactive = !completed || Boolean(driveUrl);
  const actionLabel = driveUrl ? 'Open Drive folder' : canRegister ? 'Register' : null;

  const statusChip = completed ? (
    <span className="meta shrink-0 rounded-control bg-paper-edge px-2 py-0.5 text-ink-soft">Completed</span>
  ) : (
    <span className="meta shrink-0 rounded-control bg-accent-wash px-2 py-0.5 text-accent">Open</span>
  );

  // Hover only exists on a real pointer (the utility is guarded below). Focus
  // mirrors it so a keyboard user gets the same cue, and the row itself fills
  // when anything inside it is focused, not just its title.
  const rowClass = `group relative flex min-w-0 items-center gap-4 rounded-card border border-paper-edge px-4 py-3 sm:gap-5 sm:px-5 ${interactive ? 'transition-colors hover:bg-paper-deep active:bg-paper-edge focus-within:bg-paper-deep' : 'bg-paper'}`;

  return (
    <li className="list-none">
      <div className={rowClass}>
        {showImage && imageSrc && (
          <div className="shrink-0 overflow-hidden rounded-control bg-paper-deep">
            <img
              ref={images.bind}
              src={imageSrc}
              alt=""
              width="160"
              height="96"
              loading="lazy"
              onLoad={images.onLoad}
              className={`h-14 w-20 object-contain sm:h-16 sm:w-24 ${images.imgClassName}`}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="min-w-0 break-words font-sans text-base font-semibold leading-snug text-ink">{title}</h3>
            {statusChip}
          </div>
          {program.venueName && <p className="meta mt-1 truncate text-ink-soft">{program.venueName}</p>}
          {formattedDate && <p className="meta mt-0.5 text-ink-mute sm:hidden">{formattedDate}</p>}
        </div>
        {/* The date as a fixed tabular column so rows align into a reading
            rhythm. On phones it prints under the title instead, so the
            information is never lost. The action label appears beside it on
            hover or focus: the row's cue that the whole line is a link. */}
        <div className="hidden shrink-0 items-baseline gap-4 text-right text-sm font-semibold tabular-nums sm:flex">
          <p className="text-ink-soft">{formattedDate}</p>
          {actionLabel && (
            <p className="hidden text-burgundy group-hover:block group-focus-within:block">{actionLabel}</p>
          )}
        </div>
      </div>
    </li>
  );
}
