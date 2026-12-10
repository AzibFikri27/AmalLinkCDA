import { Link } from 'react-router-dom';
import type { Program } from '../types/program';
import { formatEventDate } from '../services/programService';

interface ProgramCardProps {
  program: Program;
  titleAs?: 'h2' | 'h3';
  priority?: boolean;
  registerTo?: string;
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

// One card for both public lists. Completed programs stay visible but cannot be
// registered for; if the admin attached a Drive folder, its CTA opens that instead
// of showing the closed label. Open programs link to their register page when one
// is passed; without it the CTA points at the full program list.
export function ProgramCard({ program, titleAs: Title = 'h3', priority = false, registerTo }: ProgramCardProps) {
  const formattedDate = formatEventDate(program.eventDate);
  const completed = isProgramCompleted(program);
  const driveUrl = completed ? getMaterialsDriveUrl(program) : null;
  const ctaClass = 'mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-control bg-burgundy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep';

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-card border border-paper-edge bg-paper-deep transition-colors hover:border-burgundy/40">
      {program.imageDataUrl && (
        <div className="aspect-[16/9] overflow-hidden bg-white">
          <img src={program.imageDataUrl} alt={program.title} width="1000" height="563" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className="h-full w-full object-contain" />
        </div>
      )}

      <div className="flex flex-1 flex-col gap-5 p-6">
        <div>
          <p className={completed ? 'inline-flex items-center rounded-control bg-paper-edge px-2.5 py-1 text-[0.8125rem] font-semibold text-ink-mute' : 'inline-flex items-center rounded-control bg-accent-wash px-2.5 py-1 text-[0.8125rem] font-semibold text-accent'}>{completed ? 'Completed' : 'Registration open'}</p>
          <Title className="mt-3 break-words text-card-title text-ink">{program.title}</Title>
        </div>
        {(formattedDate || program.venueName) && (
          <dl className="space-y-2 text-sm text-ink-soft">
            {formattedDate && <div><dt className="text-[0.8125rem] font-semibold text-ink-mute">Next session</dt><dd className="mt-0.5 break-words">{formattedDate}</dd></div>}
            {program.venueName && <div><dt className="text-[0.8125rem] font-semibold text-ink-mute">Venue</dt><dd className="mt-0.5 break-words">{program.venueName}{program.venueAddress ? `, ${program.venueAddress}` : ''}</dd></div>}
          </dl>
        )}
        {program.notes && (
          <div className="border-t border-paper-edge pt-4">
            <h4 className="font-sans text-[0.8125rem] font-semibold text-ink-mute">Program notes</h4>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink-soft">{program.notes}</p>
          </div>
        )}
        {driveUrl ? (
          <a href={driveUrl} target="_blank" rel="noopener noreferrer" className={ctaClass}>Open Drive folder</a>
        ) : completed ? (
          <p className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-control border border-paper-edge bg-paper px-4 py-2.5 text-sm font-semibold text-ink-mute">Registration closed</p>
        ) : (
          <Link to={registerTo ?? '/programs'} className={ctaClass}>Register</Link>
        )}
      </div>
    </article>
  );
}
