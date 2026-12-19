# AmalLink public UI: overall redesign (evolve the brand)

## Goal

Redesign every public surface of the AmalLink participant web app so it reads as one deliberate, crafted identity instead of a template of identical cards and repeated header/eyebrow/section blocks. UI only. Backend, Firestore schema, services, and types are untouched.

This is the **second** antislop pass. The current app is already clean (warm paper, burgundy, Fraunces, node mark, light-only, reduced-motion, focus rings, states). The redesign must **add hierarchy and rhythm**, not repaint. It is not a new brand.

## Scope lock

- **In scope:** `src/index.css` tokens and component classes, `index.html` (fonts/theme), `src/components/PublicLayout.tsx`, `SplashScreen.tsx`, `AmalChat.tsx`, `AppStatus.tsx`, `LoadingMotif.tsx`, `ProgramCard.tsx`, `ProgramFeatured.tsx`, `ProgramRow.tsx`, `EditorialLink.tsx`, `ThreeNodeMotif.tsx` (only if a new variant is needed), and the four pages `HomePage.tsx`, `ProgramsPage.tsx`, `NewsPage.tsx`, `RegisterPage.tsx`.
- **Out of scope (do not touch):** `src/lib/firebase.ts`, `src/services/*`, `src/types/*`, `src/hooks/*`, `src/App.tsx` routing, `api/`, `server/`, `firestore.rules`, `firebase.json`, `.env`, `package.json` dependencies, `vite.config.ts` workbox rules, icon PNGs. `vite.config.ts` manifest color only if the paper token changes (it will not, see below). No new npm dependencies. No patch scripts (R-33).
- **Copy is frozen** (owner decision, standing override carried from `1796863684422-participant-pwa-redesign.md`). Do not rewrite headlines, CTA labels, error/empty text, or labels. Layout and hierarchy may change; wording may not.

## Direction (R-37) and dials

Reading this as: participant PWA for volunteers on a phone, warm community-network brand, evolved toward editorial clarity.

- **ENERGY 2 / RHYTHM 3 / MOTION 2.** RHYTHM is the one dial that moves (2 to 3): today every section is `eyebrow + h2 + card grid`, which is exactly the "Uniform Section Rhythm" slop pattern. The redesign makes each section a different composition while keeping one calm energy and one motion language.
- Reasons to write down (R-31): every token, layout, and component decision in the task list carries a one-line reason in a comment where it is not obvious.

## What is wrong today (findings the redesign fixes)

1. **Uniform section rhythm (R-05):** Home repeats `accent eyebrow -> H2 -> block` four times; Programs and News share the same `eyebrow + display H1 + paragraph` header. Each screen needs composition variety, not just color flips.
2. **Identical card grid (R-14):** `otherOpen` programs render N identical `ProgramCard`s (same image, padding, chip, CTA). The data is uniform, so the fix is a deliberate list/tile system, not fake variation. Adopt a list-first system (rows) for secondary programs, reserving the image tile for the featured one.
3. **Type scale is thin:** display jumps straight to card titles with little middle range; body and meta sit at one size. Add a middle step and tighten line lengths.
4. **Register page is a long form wall:** two equal columns that both read as cards; no step sense. Make the summary a quiet sidebar and the form the single focal column with clearer section breaks.
5. **Chat toggle is a pill with text + bordered white modal:** the one floating element fights the calm shell. Restyle to the brand without becoming a glass blob.
6. **`NetworkMark.tsx` is dead duplicate** of `ThreeNodeMotif` mark geometry. Remove it if unused (verify with grep first).

## Design system changes (`src/index.css`)

Keep the existing palette (it passes contrast and is the brand). Change **scale, density, and component language**, not hues.

### Typography
- Keep Fraunces (display) + Public Sans (sans). Reason: already the brand voice; replacing it would be a new brand, which the owner did not choose.
- Add a middle display step: `--text-title: clamp(1.9rem, 4.5vw, 2.75rem)` (Fraunces, lh 1.1) for section leads and the featured title; keep `--text-section` for subsections and `--text-card-title` for tiles. Three-level display scale is what restores hierarchy.
- Body measure: cap prose at `max-width: 62ch`. Reason: long lines are the current readability weakness.
- Meta/label style: one shared `.meta` (0.8125rem, 600, `ink-soft`/`ink-mute`), no tracking.

### Spacing and density
- Adopt a vertical rhythm: section padding `py-16`/`sm:py-24`, with one "quiet" band (`py-12`) between loud ones so sections alternate weight (RHYTHM 3). Reason: uniform spacing is the current monotony.

### Component classes (in `@layer components`)
- One button system: `.btn-primary` (burgundy fill), `.btn-secondary` (paper fill, burgundy border), `.btn-quiet` (text link with underline offset). All `min-h-11`, `rounded-control`, `motion-cta`, `press`. Reason: today 8+ ad-hoc button class strings drift.
- Keep `.surface-dark`, `.hero-scrim`, `.is-lift`, `.zoom-frame`, `.reveal-img`, `.press*` — reuse them, do not duplicate.
- No new shadows. Keep the single `shadow-elevated` for hero/featured/modal/chat only. Reason: flat cards already carry the page; shadows mark the focal point only (R-12).

## Section plans

### Shell: `PublicLayout.tsx`
- Header: keep `surface-dark` sticky bar, logo, skip link, desktop nav, `AppStatus`. Replace the underline active state with a **filled active chip** (burgundy `bg-burgundy` + `text-on-dark`, inactive `text-on-dark-soft`). Reason: the bottom bar uses a bar-indicator; pairing top nav with a chip gives each nav its own clear language instead of two underlines.
- Mobile bottom nav: keep 3 tabs, safe-area padding, icons. Keep the top bar indicator. This stays; it works.
- Footer: keep single-row composition. Add the display-font treatment to the wordmark to match the header; keep it flat.
- Keep landmarks, `id="main-content"`, `pb-[calc(4.75rem...)]` on `main`.

### HomePage.tsx (the biggest structural change)
Order and compositions (each section a different shape):
1. **Hero (dark, two-column).** Left: H1 + short line + primary CTA. Right: the featured program (`ProgramFeatured variant="hero"`). Loading, error, and empty states stay in the right slot exactly as now (reserved height so no CLS). No change to copy.
2. **"Also open for registration".** Replace the `ProgramRow` stack with a **compact list with a leading date/venue column** (a `<ul>` of rows where the date is a right-aligned tabular column). Reason: a scannable schedule reads as content, not a card wall. Keep row stretch-link behavior and Drive/register targets.
3. **"Keep exploring".** Keep the `EditorialLink` large/small pair but give the large one a small `ThreeNodeMotif` watermark and drop the raised shadow, so it differs from the hero.
4. **Closing CTA band.** Keep the dark block; reduce it to a single band with the motif. Do not repeat the hero headline treatment.
- Remove the duplicated "Browse open programs" CTA if it appears twice back-to-back after the restructure (keep one per viewport region).

### ProgramsPage.tsx
- Header: replace the `eyebrow + display H1 + paragraph` block with an **editorial masthead**: H1 in `--text-title`, the count on the same line (the existing "N programs accepting sign-ups" line becomes a tabular figure next to the heading), and a hairline rule. Reason: distinguish the page masthead from Home's section headers.
- Open programs: keep the featured `ProgramFeatured` then a grid; but change the secondary grid to **two-up tiles at `md` with a tighter variant** (`ProgramCard` compact: image + title + one meta line + one CTA). Reason: today the grid is 3 identical full cards.
- Completed programs: render as the compact date-column list (same component as Home's list), clearly marked complete. Reason: completed is historical, list-not-card suits it.
- Keep all loading/error/empty states and their copy.

### NewsPage.tsx
- Keep the real empty state. Restyle the masthead to the Programs masthead pattern (shared visually, not a shared component unless trivially extractable). Do not add fabricated news.

### RegisterPage.tsx
- Layout: single focal column for the form; the program summary becomes a **sticky quiet sidebar** (no card border, just a left hairline or paper-deep band) so the form is the focal point. On mobile, summary collapses above the form as a compact header block.
- Sections: keep the existing grouping (contact, guardian, program requirements, payment) but give each a numbered/rule header using `.meta` so the long form has waypoints. Keep all labels, ids, placeholders, validation, focus targets, dialogs (image + QR preview) and their keyboard traps unchanged. Reason: form logic is working and accessible; only the visual framing changes.
- Buttons use the new `.btn-primary`/`.btn-secondary`.

### AmalChat.tsx
- Toggle: replace the text pill with a round icon button (speech glyph drawn as the current inline SVG) plus an accessible `aria-label`; keep the `Chat with Amal` meaning via label only. Reason: a text pill on every screen competes with the hero CTA; an icon button is the expected chat affordance and stops the floating text. Keep `aria-expanded`, `aria-controls`, Escape, focus return.
- Panel: restyle to paper surface with a hairline border (no glass), assistant bubbles plain paper-deep (drop the white + shadow bubbles), user bubbles burgundy. Keep all logic (history slice, retry, disabled states).

### SplashScreen / LoadingMotif / AppStatus
- Splash: keep the breathing node mark and wordmark; reduce gap and use `--text-title` for the wordmark. Keep `role="status"`, `data-visible`, fade timing.
- `AppStatus`: keep both banners; restyle the update toast with the new button classes. Keep the one `backdrop-blur` only if it still reads well; otherwise remove it to stay off the glass pattern.
- `LoadingMotif`: unchanged behavior; adopt the new panel spacing.

### Shared card components
- `ProgramFeatured`: keep three image cases and hero/card variants. Only restyle: use `.btn-*`, `--text-title` for the card title, tighter meta. No new variant needed for the compact tile.
- `ProgramCard`: add a `density?: 'full' | 'compact'` prop. `compact` = image (16:9, `object-cover` only when a real cover exists), title, one meta line, one CTA, less padding. Default `full` keeps today's behavior so other callers are unaffected.
- `ProgramRow`: used by the new date-column lists. Add a `showDateColumn` layout option or evolve its markup; keep the stretch-link + Drive logic intact.

### `index.html`
- Fonts unchanged (Fraunces + Public Sans). Only touch if a weight is added; keep `theme-color` `#faf6ef`. Manifest colors unchanged.

## Implementation order

1. Grep for `NetworkMark` usage; delete it if unused.
2. `src/index.css`: add `.btn-primary/.btn-secondary/.btn-quiet`, `.meta`, `--text-title`, spacing rhythm, measure. Verify `npm run dev` boots.
3. `PublicLayout.tsx`: header active chip, footer wordmark.
4. Shared components: `ProgramCard` `density`, `ProgramRow` date-column, `ProgramFeatured` restyle, `EditorialLink`.
5. `HomePage.tsx`: hero, date-column list, explore, closing band.
6. `ProgramsPage.tsx`: masthead, compact grid, completed list.
7. `NewsPage.tsx`: masthead.
8. `RegisterPage.tsx`: sidebar + focal form, section headers, buttons (no logic changes).
9. `AmalChat.tsx`, `SplashScreen.tsx`, `LoadingMotif.tsx`, `AppStatus.tsx`.
10. `npm run build`, then `npm run preview`; full click-through.

## Risks

| Risk | Handling |
|---|---|
| Register flow regression | Touch only classNames and the summary column wrapper; keep every `id`, `ref`, `onClick`, focus target, and dialog trap. Diff the JSX structure carefully. |
| Compact grid loses meaning | Compact tiles still show title, status, one meta line, and one real CTA; never a dead tile. |
| RHYTHM 3 becomes decoration | Every composition change must map to a content reason (schedule list vs catalogue tile vs masthead). If a change has no one-line reason, drop it. |
| Footer/hero dark surfaces contrast | Keep using solid `burgundy-deep` + `on-dark` tokens only; do not introduce translucent text. |

## Validation plan (R-35, Delivery Gate)

1. `npm run build` passes with no TS errors; `npm run preview` runs; console clean on `/`, `/programs`, `/news`, `/programs/:id/register`.
2. Click-through, element by element (record the list):
   - Header nav links navigate; active chip follows route; skip link focuses `main`.
   - Hero CTA -> `/programs`; featured CTA -> register route; list rows open register or Drive folder as before.
   - Programs: `Register` opens register route; completed list rows open Drive folder when present.
   - News empty state CTA -> `/programs`.
   - Register: empty submit -> validation + focus; QR/image preview opens, traps Tab, closes on Escape; successful submit -> success block and email note.
   - Chat: toggle opens/closes, Escape closes, focus returns, send + retry work.
   - Update toast buttons (simulate `needRefresh` locally) work.
3. Contrast: run `.agents/skills/antislop-human/contrast-check.py` on every pairing used (ink-soft/paper, ink-mute/paper, burgundy/paper text, white/burgundy, on-dark/burgundy-deep, on-dark-soft/burgundy-deep, accent/accent-wash).
4. Keyboard-only pass across all screens; visible focus at every stop on paper and on dark.
5. Reduced motion: no transition runs beyond instant.
6. Viewports 375, 414, 768, 1024, 1280: no horizontal scroll, no clipping, bottom content reachable above the mobile nav.
7. Light-only confirmed (no theme toggle shipped; deliberate per R-21 with reason).

## Delivery Gate report (post-implementation, required)

Report PASS/FAIL for: R-02 (no em dash), R-03, R-05 (rhythm now varied), R-11, R-14 (card variation), R-15/R-16 (copy frozen override recorded), R-17, R-23, R-24, R-26, R-27, R-29, R-31 (reasons written), R-32, R-33, R-34 (no toggle), R-35, R-37 (direction + dials 2/3/2), R-38, R-39, R-40. Any FAIL fixed before delivery.

## Standing overrides

- CTA copy stays generic by owner decision (from the prior plan). Record, do not "fix".
- No dark mode: light-only is deliberate (warm paper brand), not deferred.
