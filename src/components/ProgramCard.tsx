import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Program } from '../types/program';
import { formatEventDate } from '../services/programService';

interface ProgramCardProps {
  program: Program;
  titleAs?: 'h2' | 'h3';
  priority?: boolean;
  onRegister?: () => void;
}

// One card for both public lists. The CTA is a link on Home and a button on
// Programs, so neither page wraps the article in a clickable container.
export function ProgramCard({ program, titleAs: Title = 'h3', priority = false, onRegister }: ProgramCardProps) {
  const [previewing, setPreviewing] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const formattedDate = formatEventDate(program.eventDate);
  const ctaClass = 'mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-control bg-burgundy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep';

  useEffect(() => {
    if (!previewing) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewing(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const actions = Array.from(
        dialogRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []
      );
      const first = actions[0];
      const last = actions[actions.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      openButtonRef.current?.focus();
    };
  }, [previewing]);

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-card border border-paper-edge bg-paper-deep transition-colors hover:border-burgundy/40">
      {program.imageDataUrl && (
        <div className="aspect-[16/9] overflow-hidden bg-white">
          {previewing ? (
            <img src={program.imageDataUrl} alt={program.title} width="1000" height="563" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className="h-full w-full object-contain" />
          ) : (
            <button
              ref={openButtonRef}
              type="button"
              onClick={() => setPreviewing(true)}
              aria-label={`View image for ${program.title}`}
              className="group/img block h-full w-full cursor-zoom-in"
            >
              <img src={program.imageDataUrl} alt="" width="1000" height="563" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className="h-full w-full object-contain transition-opacity group-hover/img:opacity-90 group-active/img:opacity-80 motion-reduce:transition-none" />
            </button>
          )}
        </div>
      )}

      {previewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 sm:p-8"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewing(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Image preview: ${program.title}`}
            tabIndex={-1}
            className="relative flex max-h-full w-full max-w-4xl flex-col rounded-card bg-paper p-2 shadow-elevated"
          >
            <button
              type="button"
              onClick={() => setPreviewing(false)}
              aria-label="Close image preview"
              className="absolute right-3 top-3 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-paper/90 text-burgundy transition-colors hover:bg-burgundy-wash active:bg-paper-edge"
            >
              <span aria-hidden="true" className="text-2xl leading-none">&times;</span>
            </button>
            <img src={program.imageDataUrl} alt={program.title} width="1000" height="563" className="max-h-[calc(100dvh-5rem)] w-full rounded-card object-contain" />
            <p className="px-2 pb-1 pt-2 text-center text-sm font-semibold text-ink-soft">{program.title}</p>
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-5 p-6">
        <div>
          <p className="inline-flex items-center rounded-control bg-accent-wash px-2.5 py-1 text-[0.8125rem] font-semibold text-accent">Registration open</p>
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
        {onRegister ? (
          <button type="button" onClick={onRegister} className={ctaClass}>Register</button>
        ) : (
          <Link to="/programs" className={ctaClass}>Register for this program</Link>
        )}
      </div>
    </article>
  );
}
