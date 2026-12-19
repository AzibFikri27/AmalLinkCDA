import { Link } from 'react-router-dom';
import { ThreeNodeMotif } from './ThreeNodeMotif';

interface EditorialLinkProps {
  title: string;
  description: string;
  actionText: string;
  route: string;
  variant: 'large' | 'small';
  // A real count from the caller. Omitted when there is nothing to count, so a
  // number is never invented for the layout.
  count?: number | null;
}

// The two "where to go next" links replaced the old pair of identical image
// cards. Size difference is the hierarchy: Programs is the live catalogue, News
// is secondary. Nothing moves on hover except the title underline, so the
// section stays quieter than the featured card. The large one carries a faint
// node watermark so it belongs to the brand without competing with the hero.
export function EditorialLink({ title, description, actionText, route, variant, count }: EditorialLinkProps) {
  const detail = typeof count === 'number' && count > 0
    ? `${actionText} (${count} ${count === 1 ? 'program' : 'programs'} open)`
    : actionText;

  if (variant === 'small') {
    return (
      <Link to={route} className="press-soft group flex min-h-11 flex-col justify-center rounded-card border border-paper-edge bg-paper-soft px-5 py-4 text-ink no-underline">
        <span className="font-display text-xl text-ink group-hover:underline group-focus-visible:underline">{title}</span>
        <span className="mt-1 text-sm leading-6 text-ink-soft">{description}</span>
        <span className="meta mt-2 text-burgundy underline decoration-burgundy/30 decoration-2 underline-offset-4 group-hover:decoration-burgundy group-focus-visible:decoration-burgundy">{detail}</span>
      </Link>
    );
  }

  return (
    <Link to={route} className="press-soft is-lift group relative flex min-h-11 flex-col justify-between overflow-hidden rounded-frame border border-paper-edge bg-paper-soft p-6 text-ink no-underline hover:border-burgundy/40 focus-visible:border-burgundy/40 sm:p-8">
      <ThreeNodeMotif variant="backdrop" size={200} className="pointer-events-none absolute -right-6 -top-6 text-burgundy/10" />
      <div className="relative">
        <span className="block font-display text-[1.75rem] leading-tight text-ink group-hover:underline group-focus-visible:underline">{title}</span>
        <span className="measure mt-2 block text-ink-soft">{description}</span>
      </div>
      <span className="meta relative mt-6 inline-flex min-h-11 items-center text-burgundy underline decoration-burgundy/30 decoration-2 underline-offset-4 group-hover:decoration-burgundy group-focus-visible:decoration-burgundy">{detail}</span>
    </Link>
  );
}
