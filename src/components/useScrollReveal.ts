import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

interface ScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
}

// The reveal happens once per section, and it has to be decided before the
// first paint: anything already on screen must snap in, or the first frame
// would show it at opacity 0 and flash. The decision runs in the ref callback,
// which fires during commit, before the browser paints.
//
// The node is compared by identity. React detaches and re-attaches refs on
// every commit with a fresh callback, so observing unconditionally would loop:
// the reveal re-renders, the re-render re-attaches, the reveal runs again.
//
// A page can mount this hook before its target exists (RegisterPage renders a
// loading view first); the attach then arrives with the real node later and the
// decision runs on it.
//
// No IntersectionObserver, or reduced motion, reveals the node immediately.
// A route change hides it again so the next attach can make a fresh decision;
// memorising only the visible state would let a back navigation stay hidden.
//
// `revealNow` is for a caller that swaps an element's content in the same tick
// (RegisterPage's success panel) and must not let it fade against a scroll or
// focus move.
export function useScrollReveal(options?: ScrollRevealOptions): {
  ref: RefObject<HTMLDivElement | null>;
  attach: (node: HTMLDivElement | null) => void;
  className: string;
  revealNow: () => void;
} {
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const attachedPath = useRef(pathname);
  const stopRef = useRef<(() => void) | null>(null);
  const [state, setState] = useState<{ path: string; revealed: boolean }>({ path: pathname, revealed: false });

  // While the state belongs to another route, the element is hidden regardless
  // of what this node already showed, which is what a navigate must reset to.
  const revealed = state.path === pathname && state.revealed;

  const reveal = useCallback(() => {
    // Idempotent: React drops the update when the value is already true, and
    // the observer callback fires again under StrictMode's second mount.
    setState({ path: attachedPath.current, revealed: true });
  }, []);

  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      if (ref.current === node) return;
      stopRef.current?.();
      stopRef.current = null;
      ref.current = node;
      if (!node) return;

      // The render happens before the pathname effect below, so the route reset
      // is applied here, on the node that is actually being observed.
      if (attachedPath.current !== pathname) {
        attachedPath.current = pathname;
        setState({ path: pathname, revealed: false });
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
        reveal();
        return;
      }

      // Anything at or above 90% of the viewport height is already being read,
      // so it gets the revealed state with no transition. Only what is still
      // below the fold animates as the user scrolls to it. A staggering
      // container is judged by its first child: the container's own top can sit
      // below the line while the first row or card is already visible.
      const snapLine = window.innerHeight * 0.9;
      const rect = node.getBoundingClientRect();
      const firstChild = node.firstElementChild?.getBoundingClientRect();
      if (rect.top < snapLine || (firstChild !== undefined && firstChild.top < snapLine)) {
        reveal();
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          reveal();
        },
        {
          threshold: options?.threshold ?? 0.15,
          rootMargin: options?.rootMargin ?? '0px 0px -8% 0px',
        },
      );
      observer.observe(node);
      stopRef.current = () => observer.disconnect();
    },
    // A new pathname must produce a new callback, or React keeps the old ref and
    // the route reset above never runs. Options are constants at every call
    // site, so a changed options object never re-observes the same node.
    [reveal, pathname], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useLayoutEffect(() => () => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  return {
    ref,
    attach,
    className: revealed ? 'reveal is-revealed' : 'reveal',
    revealNow: reveal,
  };
}
