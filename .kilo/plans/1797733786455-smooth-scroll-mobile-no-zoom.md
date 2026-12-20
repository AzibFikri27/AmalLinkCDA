# Plan: Smooth page scroll + mobile no-zoom (PWA)

## Goal
1. Scrolling feels smooth across the app (native, momentum-based, no jank), and in-page anchor/skip-link jumps glide instead of snapping.
2. On mobile the installed/standalone PWA cannot be pinch-zoomed, double-tap-zoomed, or auto-zoomed on input focus.

## Constraints found in the codebase (read before editing)
- `index.html:5` viewport is `width=device-width, initial-scale=1.0` with **no** `maximum-scale` / `user-scalable`.
- `src/index.css:125-152` already has a `prefers-reduced-motion: reduce` block that forces `scroll-behavior: auto !important`, so reduced-motion users stay jump-scroll.
- `src/index.css:70-84` base `html`/`body` set background, font, margins only.
- Register form controls (`src/pages/RegisterPage.tsx:539-604`) use Tailwind `text-ink` without a text size class -> computed 16px (safe, no iOS focus zoom). Do **not** shrink them below 16px, or iOS will zoom on focus regardless of the viewport meta.
- Locking page zoom is **accessibility-breaking** (WCAG 1.4.4 / 1.4.10). Two mitigation options were offered; the recommended path below turns off autorotation/overscaled standalone display and locks zoom via viewport, while keeping a note that zoom can be re-enabled from OS/browser settings (Android Chrome & iOS user settings still override the meta).

## Decisions
- Lock zoom by updating `<meta name="viewport">` to `width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover`.
  - `viewport-fit=cover` is added so the existing `env(safe-area-inset-*)` paddings in `PublicLayout.tsx:50,72` and `AmalChat.tsx:190` resolve on notched devices now that the PWA uses `standalone` + this viewport.
- Smooth scrolling is implemented in CSS (`scroll-behavior: smooth` on `html`) so the skip link (`PublicLayout.tsx:30`) and any future hash navigation glide, plus `overscroll-behavior-y: none` to stop the iOS rubber-band that reads as "unsticky" and prevent pull-to-refresh clobbering the PWA.
- Touch momentum stays native (`-webkit-overflow-scrolling: touch` is default in modern iOS; no need to add it) — do not add a JS smooth-scroll library; native is the smoothest and cheapest path.
- Keep the reduced-motion override intact (it already disables smooth scroll and reveal motion).
- Route-change scroll reset: `RegisterPage.tsx:380` uses `window.scrollTo({ top: 0 })`. This must NOT animate when navigating/success. Keep it instant by passing `behavior: 'instant'` there. There is no per-route ScrollToTop component today; out of scope unless the user asks, but note it in follow-up.

## Ordered tasks
1. **`index.html`**
   - Replace line 5 viewport meta with:
     `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover" />`
2. **`src/index.css`** — inside `@layer base` `html` rule (lines 70-74) add:
   - `scroll-behavior: smooth;`
   - `scroll-padding-top: 5rem;` (offset the 64–80px sticky header `PublicLayout.tsx:31` so `#main-content` / hash targets aren't hidden under it on desktop; on mobile header is 64px + AppStatus, 5rem is a safe floor).
   - In the `body` rule (lines 76-84) add: `overscroll-behavior-y: none;`
   - Do not add a `scroll-behavior: smooth` reset for inputs; leave the existing reduced-motion `!important` block untouched (index.css:129).
3. **`src/pages/RegisterPage.tsx:380`**
   - Change to `window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });` (or `'auto'`) so the post-submit focus/scroll does not fight the new smooth behavior and re-introduce the "rising panel" jank the code comment warns about.
4. **`src/components/AmalChat.tsx:48`** — already uses `behavior: 'smooth'` explicitly on the inner container; leave as-is (it inherits nothing from `html`). Verify it still respects reduced motion: add a guard `window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'` to the `scrollTo` call so it matches the new motion policy.

## Risks / notes
- Zoom lock is a deliberate accessibility downgrade. If the user later wants to keep pinch-zoom, drop `maximum-scale`/`user-scalable` and rely only on the 16px input rule (already satisfied today). Flag in PR description.
- `scroll-padding-top: 5rem` is a guess at header height; verify with the skip link and any `#` anchor on a 375px phone and a 1440px desktop; adjust to `5.5rem` if the header + AppStatus overlaps.
- `overscroll-behavior-y: none` prevents pull-to-refresh; acceptable for an installed PWA (pull-to-refresh would bypass the SW anyway). Confirm no screen relies on it.
- No change to the hero `<video>` autoplay or `useScrollReveal` snap line; smooth scroll does not affect the IntersectionObserver reveal timing.

## Validation
- `npm run build` (runs `tsc -b`) passes.
- `npm run preview`, then:
  - Phone (or DevTools device emulation, then a real device via the installed PWA): pinch-zoom does nothing, double-tap does not zoom, focusing `/programs/:id/register` inputs does not zoom.
  - Page scroll is smooth and has no rubber-band bounce past top/bottom.
  - Keyboard `Tab` to the "Skip to main content" link, Enter: page glides to `#main-content` and the heading is fully visible below the sticky header.
  - With "Reduce motion" enabled at the OS level: scrolling jumps (no glide) and reveals snap instantly.
  - `/programs/:id/register` submit success still resets to top without a slow glide.
  - Amal chat: opening and new messages scroll the message list to bottom smoothly; with reduced motion it jumps.

## Out of scope
- Elliptical JS scroll libraries (Locomotive, Lenis) — rejected; native CSS is smoother and cheaper.
- Per-route scroll-to-top on nav — not requested; can be added later if back/forward restores an awkward offset.
