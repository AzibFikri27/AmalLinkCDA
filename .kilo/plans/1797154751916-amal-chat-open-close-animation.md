# Amal Chat: Open/Close Animation

## Goal

Animate the "Chat with Amal" panel when it opens and closes: it rises and fades up from the
bottom-right toggle button, and the toggle button fades/scales out while the panel is open and
returns on close. Motion stops under `prefers-reduced-motion` and is gone after the close
transition completes (panel is unmounted, no invisible but focusable layer left behind).

## Constraints / Decisions

- Stack: React 19 + Vite 6 + **Tailwind v4** (CSS-first `@theme`, no config file). No animation
  library is installed and none should be added. Use CSS transitions only.
- House style: `200ms`, `ease-out`, `motion-reduce:transition-none` (see `SplashScreen.tsx:41`,
  `PublicLayout.tsx:61`). Global reduced-motion kill switch already exists in `src/index.css:94-102`.
- Selected style: **rise + fade from the button** — panel `translateY(10px) → 0`, `scale(0.95) → 1`,
  `opacity 0 → 1`; toggle button `opacity 1 → 0`, `scale(1) → 0.9` while open.
- Transform origin: use `origin-bottom` on the panel. On mobile it is `inset-x-4` (bottom-anchored);
  on desktop it is `right-6` (bottom-right). In both cases the scale grows from the bottom edge, which
  is where the toggle button sits. The toggle keeps its default centre origin.
- Conversation state is kept across close/reopen (already the case because `AmalChat` is mounted in
  the layout; nothing to change).
- Follow the `SplashScreen` exit pattern: keep the panel mounted during the exit transition, then
  drop it from the tree. Use the `transitionend` + timer-fallback approach.

## Touch point

Single file: `src/components/AmalChat.tsx` (only). No CSS file changes needed — all classes are
Tailwind utilities.

Relevant existing lines:

- `16` `const [isOpen, setIsOpen] = useState(false);`
- `44-49` open side effect (focus input + scroll to bottom) — unchanged.
- `57-68` Escape handler — unchanged (it already just calls `setIsOpen(false)`, which now triggers the
  exit transition).
- `70-74` focus-return effect — currently focuses the toggle on **every** render where `isOpen` is
  false, including the first one. Fix with a "has been opened" ref (task 4).
- `129-144` toggle button — replace `hidden`/`flex` with opacity + scale transition; keep the button
  in the DOM and make it non-interactive while open.
- `146-153` panel conditional render — replace `{isOpen && ( … )}` with the mounted/exiting pattern.

## Implementation tasks (ordered)

### 1. Mount/unmount state machine

Use two pieces of state plus a ref. Do **not** render the panel when closed:

```tsx
const [isOpen, setIsOpen] = useState(false);          // existing: user intent
const [isPanelMounted, setIsPanelMounted] = useState(false); // in the DOM (open or exiting)
const [isVisible, setIsVisible] = useState(false);    // drives the CSS classes
const panelRef = useRef<HTMLDivElement>(null);
```

Render the panel with `{isPanelMounted && ( … )}` and `data-visible={isVisible}`.

A single effect on `isOpen` runs the machine:

1. **Opening** (`isOpen === true`):
   - `setIsPanelMounted(true)` — the node mounts with `data-visible="false"` (closed classes).
   - `requestAnimationFrame` (cancel in cleanup) → `setIsVisible(true)` so the transition runs.
     Without this frame the class flips in the same paint and the browser skips the entry animation.
2. **Closing** (`isOpen === false`): `setIsVisible(false)`; listen once for `transitionend` on
   `panelRef.current` (ignoring bubbled events from children by checking
   `event.target === panelRef.current`) and also start `setTimeout(finish, TRANSITION_MS)` at 220ms as
   the fallback (reduced motion, StrictMode). `finish()` calls `setIsPanelMounted(false)`, is
   idempotent, and both the listener and timer are cleaned up in the effect cleanup. That cleanup also
   cancels a pending exit when the user reopens within 200ms, so the panel cannot unmount while open.

`TRANSITION_MS = 220` matches `SplashScreen`'s 20ms slack over the 200ms transition.

### 2. Panel classes

Replace the panel `className` (line 152) with a base + state conditional. Keep all existing layout
classes; add transition classes:

Base (unchanged placement / structure):
`fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex max-h-[80vh] flex-col rounded-2xl bg-paper shadow-elevated md:bottom-6 md:right-6 md:left-auto md:w-[24rem]`

Add:
`origin-bottom transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none`

State:
- open: `translate-y-0 scale-100 opacity-100`
- closed: `pointer-events-none translate-y-2.5 scale-95 opacity-0`

`translate-y-2.5` = 10px (the selected rise) and `scale-95` = 0.95 (0.96 rounds to the nearest
Tailwind step; visually identical).

- `ref={panelRef}` on the panel is required by the exit step (task 1). Since the panel only exists
  after `isPanelMounted` flips, the closing effect reads the node **from the effect body**, not from a
  stale render — run the close branch in a separate `useEffect` keyed on `isOpen === false` **and**
  `isPanelMounted === true` so `panelRef.current` is populated when the listener is attached.

Do not add `aria-hidden` or `inert` here: while exiting the panel is still partly visible, and when it
is closed it is no longer in the DOM at all (task 1).

### 3. Toggle button classes

Replace the `isOpen ? 'hidden' : 'flex'` (lines 136-138) with a permanent `flex` plus:

`transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none`
plus `hover:scale-[1.02] active:scale-[0.98]` (already present — note: `transform` is now in the
transition property list, so hover scale remains smooth; the base `transition-transform` on line 136
is replaced by the new property list).

State:
- closed: `opacity-100 scale-100`
- open: `pointer-events-none scale-90 opacity-0`

Accessibility while open (button stays in DOM, invisible):
`aria-hidden={isOpen || undefined}`, `tabIndex={isOpen ? -1 : 0}`.
Keep `aria-expanded={isOpen}`, `aria-haspopup="dialog"`, `aria-controls={isOpen ? panelId : undefined}`
on lines 133-135 unchanged. The close path (Escape, close button) still works; the toggle is not
reachable while the panel is open, which matches today's `hidden` behaviour.

### 4. Focus handling

- Open effect (lines 44-49): unchanged — focusing the input when the panel starts opening is fine.
- Close effect (lines 70-74): today it calls `toggleRef.current?.focus()` on every render where
  `isOpen` is false, including the first one after mount, so the chat button may already be receiving
  focus on page load. Fix with a "has been opened" ref:

  ```tsx
  const hasOpenedRef = useRef(false);
  useEffect(() => {
    if (isOpen) { hasOpenedRef.current = true; return; }
    if (hasOpenedRef.current) toggleRef.current?.focus();
  }, [isOpen]);
  ```

  The button is now always rendered (only faded), so focusing it during the exit is correct and
  matches how a modal hands focus back. Keep the `[isOpen]` dependency so focus moves exactly once per
  close.

### 5. Respect reduced motion for the unmount timing

If reduced motion is on, transitions are ~0ms (global rule), so `transitionend` still fires immediately.
The 220ms fallback is still safe. No extra code needed, but verify in the browser that the panel still
unmounts (it will, via the fallback).

## Edge cases to verify

1. Open → close → open within 200ms: panel must not get stuck at opacity 0 or double-unmount.
2. StrictMode double mount in dev: panel mounts closed, opens on click, closes and unmounts cleanly.
3. Escape closes and focus lands on the toggle.
4. Reopen keeps the full conversation (state not reset).
5. Mobile (<768px) and desktop (≥768px) placement both animate from the bottom.
6. `prefers-reduced-motion: reduce`: no movement, instant open/close, panel still unmounts.
7. Panel `aria-modal="true"` is only in the DOM while open/exiting; never present when closed.
8. Toggle button is not tab-reachable while the panel is open.
9. No layout shift of surrounding content (the panel is `fixed`, so this should hold).
10. Page-load focus: confirm that closing the chat is the only time the toggle steals focus.

## Validation

- `npm run build` (`tsc -b && vite build`) must pass. There is no `lint` script in `package.json`, so
  the type-check inside `build` is the static gate.
- Manual: open/close via button, header X, and Escape on mobile and desktop viewports; confirm the
  animation, reduced-motion behaviour (DevTools "Emulate CSS prefers-reduced-motion: reduce"), and the
  edge cases above.
- No new dependencies. Diff should touch only `src/components/AmalChat.tsx`.

## Out of scope

- Animating individual message bubbles, the loading dots, or the header.
- Adding a `@theme` easing/duration token (project has none; do not introduce one for a single
  component).
- Animating the RegisterPage lightboxes or AppStatus toast.
