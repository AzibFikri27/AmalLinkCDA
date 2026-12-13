// The logo's three linked people, redrawn as a small inline mark.
// Shared by the HomePage hero label and the bootstrap splash.
export function NetworkMark({ size = 28, className }: { size?: number; className?: string }) {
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
      <circle cx="16" cy="9" r="3.4" />
      <circle cx="8" cy="22" r="3.4" />
      <circle cx="24" cy="22" r="3.4" />
      <path d="m14.4 12 1.6 3.4 1.6-3.4" />
      <path d="m9.6 20 2.4-2" />
      <path d="m22.4 20-2.4-2" />
      <path d="M11.4 22h9.2" />
    </svg>
  );
}
