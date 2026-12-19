import {
  Children,
  createElement,
  useCallback,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { useScrollReveal } from './useScrollReveal';

type RevealTag = 'div' | 'section' | 'ul' | 'article' | 'aside';

interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: RevealTag;
  stagger?: boolean;
  staggerStep?: number;
  maxStagger?: number;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

// One reveal helper for every public page, so sections share a single timing
// instead of each page inventing its own. The wrapper keeps the caller's tag
// and class list, so layout participants (a grid child, a list) stay the same.
// With `stagger` the children get `.reveal-child` and a capped delay: the
// parent's observer drives them, one observer per section rather than per row.
export function Reveal({
  as: Comp = 'div',
  stagger = false,
  staggerStep = 60,
  maxStagger = 180,
  className,
  children,
  ref: callerRef,
  ...rest
}: RevealProps) {
  const { attach, className: revealClass } = useScrollReveal();

  // The hook's ref is what the observer reads, and the caller's ref is the only
  // one code outside sees, so one callback feeds both. `createElement`'s
  // overloads reject a union of per-tag element types here.
  const observe = useCallback(
    (node: HTMLDivElement | null) => {
      attach(node);
      if (typeof callerRef === 'function') callerRef(node);
      else if (callerRef) (callerRef as { current: HTMLDivElement | null }).current = node;
    },
    [attach, callerRef],
  );

  return createElement(
    Comp,
    { ref: observe, className: `${revealClass}${className ? ` ${className}` : ''}`, ...rest },
    stagger
      ? Children.toArray(children).map((child, index) => (
          // The parent's reveal drives these, and the delay is capped so a long
          // list never waits longer than one beat. `display: contents` keeps the
          // wrapper out of layout; its opacity still composites the children,
          // and each child's own layout classes (grid cell, stretched link)
          // are untouched.
          <div
            key={index}
            className="reveal-child"
            style={{ display: 'contents', '--reveal-delay': `${Math.min(index * staggerStep, maxStagger)}ms` } as CSSProperties}
          >
            {child}
          </div>
        ))
      : children,
  );
}
