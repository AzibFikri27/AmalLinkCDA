import { useEffect, useRef } from 'react';

const FADE_MS = 220;

// Re-adding the same hidden node would not re-run its opacity transition, so
// StrictMode's second mount is detected here and the fade completes on the
// timer instead of waiting for a transitionend that will never fire.
let hiddenBefore = false;

// Cold-load splash: the AmalLink mark, wordmark and tagline on paper.
// It fades out once the app is ready, then tells the parent to drop it from
// the tree so it cannot intercept clicks. Read-only for assistive tech.
export function SplashScreen({ visible, onExited }: { visible: boolean; onExited?: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible) return;
    const node = rootRef.current;
    const remount = hiddenBefore;
    hiddenBefore = true;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onExited?.();
    };
    if (!remount) node?.addEventListener('transitionend', finish, { once: true });
    const fallback = setTimeout(finish, FADE_MS);
    return () => {
      node?.removeEventListener('transitionend', finish);
      clearTimeout(fallback);
    };
  }, [visible, onExited]);

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      data-visible={visible}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-paper px-6 text-center transition-opacity duration-200 ease-out data-[visible=false]:pointer-events-none data-[visible=false]:opacity-0 motion-reduce:transition-none"
    >
      <SplashMark />
      <div>
        <p className="text-title font-display text-burgundy">AmalLink</p>
        <p className="mt-1 text-sm text-ink-soft">Community programs and participation.</p>
      </div>
      <span className="sr-only">AmalLink is getting ready.</span>
    </div>
  );
}

// Nodes breathe in a 0/160/320ms stagger: three people waking together, not
// three spinners. Each node is wrapped in a <g> so its own origin scales it.
// This geometry is a copy of ThreeNodeMotif's mark; keep the two in sync. It is
// duplicated because the splash drives its own keyframes (splash-node) rather
// than the loading mark's. Motion is the "initializing" affordance (MOTION 2);
// reduced motion snaps it.
function SplashMark() {
  const node = 'origin-center animate-[splash-node_1.4s_ease-in-out_infinite] motion-reduce:animate-none';
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="text-burgundy">
      <g className={node} style={{ animationDelay: '0ms' }}>
        <circle cx="16" cy="9" r="3.4" />
      </g>
      <g className={node} style={{ animationDelay: '160ms' }}>
        <circle cx="8" cy="22" r="3.4" />
      </g>
      <g className={node} style={{ animationDelay: '320ms' }}>
        <circle cx="24" cy="22" r="3.4" />
      </g>
      <path d="m14.4 12 1.6 3.4 1.6-3.4" />
      <path d="m9.6 20 2.4-2" />
      <path d="m22.4 20-2.4-2" />
      <path d="M11.4 22h9.2" />
    </svg>
  );
}
