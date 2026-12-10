import { Link } from 'react-router-dom';
import type { CtaCardItem } from '../types/cta';

interface CtaCardProps {
  item: CtaCardItem;
}

export function CtaCard({ item }: CtaCardProps) {
  return (
    <article className="h-full overflow-hidden rounded-card border border-paper-edge bg-paper-deep transition-colors hover:border-burgundy/40">
      <Link to={item.route} className="group flex h-full flex-col" aria-label={`${item.title}: ${item.actionText}`}>
        <div className="aspect-[16/9] overflow-hidden bg-paper-edge">
          <img src={item.imageUrl} alt={item.imageAlt} width="1000" height="563" loading="lazy" className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-[1.5rem] leading-snug text-ink">{item.title}</h3>
          <p className="mt-2 leading-6 text-ink-soft">{item.description}</p>
          <span className="mt-auto inline-flex min-h-11 items-center pt-5 font-semibold text-burgundy group-hover:underline">{item.actionText}</span>
        </div>
      </Link>
    </article>
  );
}
