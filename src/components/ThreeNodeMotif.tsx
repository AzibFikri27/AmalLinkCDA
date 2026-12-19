interface ThreeNodeMotifProps {
  variant?: 'mark' | 'backdrop' | 'breathe';
  size?: number;
  className?: string;
}

// The logo's three linked people, drawn inline so it can pick up the current
// text colour on paper, burgundy-deep and the hero. Three variants:
// mark: the static small icon (hero label, NewsPage).
// breathe: the same geometry with the nodes breathing while data loads, the
// only loop in the app and only rendered while loading.
// backdrop: a large low-contrast stroke-only triangle and three dots, used
// once behind the hero and once inside the dark CTA block so the logo geometry
// stays recognisable without becoming wallpaper.
export function ThreeNodeMotif({ variant = 'mark', size = 28, className }: ThreeNodeMotifProps) {
  if (variant === 'backdrop') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 400 380"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        className={className}
      >
        <path d="M200 48 96 320h208z" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle className="hidden lg:block" cx="200" cy="48" r="9" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <circle className="hidden lg:block" cx="96" cy="320" r="9" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <circle cx="304" cy="320" r="9" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }

  // The breathing mark reuses the splash stagger (0/160/320ms) so loading in
  // the page reads as the same wake-up as the cold load.
  const node = variant === 'breathe'
    ? 'origin-center animate-[breath-node_1.4s_ease-in-out_infinite] motion-reduce:animate-none'
    : undefined;
  const delay = (ms: number) => (variant === 'breathe' ? { animationDelay: `${ms}ms` } : undefined);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className={className}
    >
      <g className={node} style={delay(0)}>
        <circle cx="16" cy="9" r="3.4" />
      </g>
      <g className={node} style={delay(160)}>
        <circle cx="8" cy="22" r="3.4" />
      </g>
      <g className={node} style={delay(320)}>
        <circle cx="24" cy="22" r="3.4" />
      </g>
      <path d="m14.4 12 1.6 3.4 1.6-3.4" />
      <path d="m9.6 20 2.4-2" />
      <path d="m22.4 20-2.4-2" />
      <path d="M11.4 22h9.2" />
    </svg>
  );
}
