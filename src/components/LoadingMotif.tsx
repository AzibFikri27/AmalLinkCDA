import { ThreeNodeMotif } from './ThreeNodeMotif';

interface LoadingMotifProps {
  message: string;
  className?: string;
}

// One loading block for both Home and Programs: the product's own mark breathes
// instead of a spinner, and the reason the page is waiting is spelled out so an
// empty slot never looks broken. Always render at most one on a page.
export function LoadingMotif({ message, className = '' }: LoadingMotifProps) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center rounded-frame border border-paper-edge bg-paper-deep px-6 py-12 text-center ${className}`}>
      <ThreeNodeMotif variant="breathe" size={56} className="text-burgundy" />
      <p className="mt-4 font-medium text-ink-soft">{message}</p>
    </div>
  );
}
