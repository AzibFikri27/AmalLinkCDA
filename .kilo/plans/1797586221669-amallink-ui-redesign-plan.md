# AmalLink UI Redesign Plan

## Goal

Redesign the AmalLink public UI so it stops feeling monotonous, while keeping the existing brand identity (paper / burgundy / forest palette, Fraunces + Public Sans). Raise energy, strengthen the 3-node logo motif, and satisfy the antislop rules (core + antislop-ui).

## Design Read (locked)

> Reading this as: community program directory for volunteers and participants, in a warm editorial-heritage visual language with a strong geometric 3-node motif, dial **ENERGY 2 / RHYTHM 3 / MOTION 2**.

Mode context: `antislop active: during (global preference)`.

## Locked decisions

| # | Decision | Source |
|---|----------|--------|
| D1 | Keep identity: keep paper `#FAF6EF`, burgundy `#7A1E3A`, forest `#1E5E3A`, Fraunces display + Public Sans body. Raise energy inside that identity, no palette replacement. | User Q1 = "1" |
| D2 | Program hierarchy: "Kad utama + senarai". Featured program gets a large card with full-bleed image and full CTA. Other programs become compact rows/list with ghost CTA. Applies to Home and ProgramsPage. | Q2 |
| D3 | Add an optional `heroImageDataUrl` field to `Program`. Featured/primary cards use it when present. Admin app is out of scope; new UI must be tolerant of missing field. | Q3 |
| D4 | Fallback when a program has no hero image: poster layout, `object-contain` inside a `paper-deep` panel (no crop, no white box styling). | Q4 |
| D5 | 3-node motif is applied at exactly two places: hero background line-art (large triangle/nodes stroke, not a grid) and one dark CTA block. Also replaces the spinner for loading state with a breathing 3-node mark. No motif in every section. | Q5 |
| D6 | Replace "More from AmalLink" (`CtaCard` x2) with two editorial links of differing size. Real counts only, no invented stats. Drop generic Unsplash images from that section. | Q6 |
| D7 | Light-only theme. Keep `color-scheme: light`. No theme toggle. Write the brand reason in a code comment. | Q7 |
| D8 | MOTION 2. Interaction-driven motion only: hover/press states, one hero settle, image fade-in on load, breathing motif only while loading. No scroll-triggered reveal, no decorative loops. | Q8 |
| D9 | Hover kit: featured image zoom (scale 1.03, 300ms), card lift 2px with border to `burgundy/40`, row title underline, button background shift plus `translate-y(1px)` on active. CSS transitions only. | Q9 |
| D10 | Reveal set: keep existing 200ms hero settle, add featured image opacity fade-in on load, replace spinner with the breathing 3-node mark while loading. No new scroll reveal. | Q10 |
| D11 | Chat stays as-is (panel transition and typing dots untouched except shared token adoption). Add CTA press feedback across controls. | Q11 |

## Locked: motion (MOTION 2)

Purpose of every animation (R-19), one line each:

| Motion | Purpose | Where | Reduced motion |
|--------|---------|-------|----------------|
| Hero settle (existing, 200ms, WAAPI) | tells the user the page finished loading after the splash | Home hero | snaps (existing guard) |
| Featured image fade-in (200ms, opacity only) | masks the decode pop of a large image; no layout movement | `ProgramFeatured` | snaps |
| Card lift + border (150ms transform/border) | confirms a card is interactive and shows the hover target | `ProgramCard`, `ProgramFeatured` | transform removed, border kept |
| Image zoom on hover (300ms scale 1.03) | shows the image belongs to the clickable card, gives the eye a focal cue | `ProgramFeatured`, `ProgramCard` image wrapper | off |
| Row background + title underline (120ms colour/underline) | shows the row is a link without moving layout | `ProgramRow` | underline stays, transition snaps |
| Button background + `translate-y(1px)` on active | press feedback that proves the control registered the tap | all primary/ghost CTAs | colour only |
| Breathing 3-node mark (loop, ~1.4s) | loading indicator with the product's own shape instead of a spinner | loading states (hero slot, open programs) | snaps, static mark shown |
| Chat typing dots (existing) | shows the assistant is working | `AmalChat` | unchanged |

Rules the implementer must hold:

- Implement with CSS transitions/classes. Do not add a motion library, a scroll observer, or JS animation timers.
- No animation on more than one element at a time in a section. No fade-up stacks, no parallax, no pinning.
- Every transition sits behind the existing `prefers-reduced-motion: reduce` block in `src/index.css`; any inline/WSAPI motion keeps its own matchMedia guard (as `settleHero` already does).
- No hover motion on touch targets that only exist on hover: hover effects must degrade to the base style on touch, and the `:active` press feedback is the touch affordance.
- The breathing mark is the only loop, it only renders while loading, and it must stop when data arrives.

## Brand reasons to record (R-31)

- **Palette kept:** it already signals a community/charity identity (paper + burgundy + forest); swapping it would erase the brand.
- **Fraunces kept:** display serif gives the editorial, human warmth a community program directory needs; Public Sans carries body text for readability.
- **Forest accent limited to status and one focal CTA:** the accent must stay an accent, not become a page-wide colour.
- **3-node motif kept to hero + one CTA block:** the logo geometry is the one element that makes the design recognisably AmalLink; dosing it prevents it becoming wallpaper.
- **Hero featured image used `object-cover`:** a poster needs a focal moment; text posters use the fallback poster layout instead of being cropped.
- **Light theme:** `color-scheme: light` is set because the paper surface is part of the brand; no dark default "for looking tech".
- **No gradients or glow in this redesign:** neither serves a hierarchy goal here; contrast, type scale, and layout variation carry the energy.

## File changes

### Tokens and base styles
- `src/index.css`
  - Add tokens if missing: a dark surface for the motif CTA block (use existing `burgundy-deep`/`ink`, do not invent new hues), a mid-tone surface `paper-soft` between `paper` and `paper-deep` if needed to widen elevation contrast, and a smaller `radius-node` for motif decorations.
  - Keep single focus style (`outline: 3px solid var(--color-burgundy)`) and the `prefers-reduced-motion` block.
  - Do not add grid/dot/gradient background patterns.
  - Add comment: `/* Light theme only: paper is part of the brand. Adding a toggle means both modes must pass contrast (R-34). */`
  - Add the shared motion classes here (no per-component ad-hoc timings):
    - `@utility` or plain classes: `.is-interactive` (transition-colors/transform, 150ms), `.press` (`active:translate-y-px`), `.zoom-frame img` (transition transform 300ms, `group-hover:scale-[1.03]`), `.reveal-img` (opacity 0 -> 1, 200ms, plus a no-JS/`onLoad` fallback).
    - Keep the existing `@keyframes splash-node` and add `@keyframes breath-node` if the three-node loading mark needs its own timing, reusing the same 1.4s stagger pattern.
    - The existing `prefers-reduced-motion` block already kills all animation/transition; confirm it covers the new classes and remove transform-only hover rules there if needed.

### New components (add, do not rename existing public components unnecessarily)
- `src/components/ThreeNodeMotif.tsx` (or reuse `NetworkMark` with a variant prop)
  - Signature: `{ variant: 'mark' | 'backdrop'; size?: number; className?: string }`.
  - `backdrop` is a large, low-contrast stroke-only triangle + 3 dots, `aria-hidden="true"`, no animation. Used once behind the hero.
  - `mark` keeps the current `NetworkMark` behaviour; loading uses it with a breathing animation.
- `src/components/ProgramFeatured.tsx`
  - Props: `program: Program`, `registerTo?: string`, `priority?: boolean`.
  - If `program.heroImageDataUrl`: `<img src=heroImageDataUrl loading="eager" fetchpriority="high" width=... height=... class="object-cover aspect-[16/9]" />`, wrapped in a `zoom-frame` so hover scales the image by 1.03.
  - Else if `program.imageDataUrl`: poster fallback: `object-contain` inside a `paper-deep` panel with `aspect-[4/3]` on mobile, `[16/9]` on `lg`. No zoom on the fallback (poster text must not crop).
  - Else: motif backdrop plus heading + date/venue, no blank box.
  - Content: title, date, venue, notes (truncated to a reasonable length with a "View details" link if long), and one full `Register for this program` CTA (only if still open).
  - For completed programs: no CTA, or `Open Drive folder` if `getMaterialsDriveUrl(program)` resolves.
  - Interaction: card lifts 2px on hover (border to `burgundy/40`), image fades in on load (opacity only, 200ms), CTA has the press state. `onLoad` flips a state class so a cached image resolves immediately; under reduced motion the fade is skipped by CSS.
- `src/components/ProgramRow.tsx`
  - Props: `program: Program`, `registerTo?: string`, `showImage?: boolean`.
  - Layout: optional small 96x96 (mobile) / 160x96 (desktop) thumbnail, title, date, venue, status pill, and a ghost `Register` link. No poster.
  - Interaction: whole row is one link area (use a single `<a>` wrapping the content or a stretched-link pattern with the title as the accessible name); hover background `paper-deep`, title underline; active background `paper-edge`. No transform so the list does not jump when moving the pointer.
  - Renders `<article>` with `min-w-0 break-words`.
- `src/components/EditorialLink.tsx`
  - Props: `title`, `description`, `actionText`, `route`, `variant: 'large' | 'small'`, `count?: number | null`.
  - `count` is rendered only if the caller passes a real number; never a hard-coded number.
  - Interaction: large variant has the card lift; small variant is a text link with underline on hover; both have press feedback.
  - Removes em dash style; plain text only.

### Refactors
- `src/components/ProgramCard.tsx`
  - Keep `isProgramCompleted` and `getMaterialsDriveUrl` (they are exported and used elsewhere). Keep the card component as the compact grid card used for programs beyond the second.
  - Change image from `object-contain` to `object-cover` with fixed aspect ratio, using `heroImageDataUrl` if present then `imageDataUrl` (image wrapper gets the `zoom-frame` hover scale; fallback `object-contain` images get no zoom).
  - Full burgundy CTA only when `registerTo` is provided; otherwise the CTA becomes a ghost link to `/programs`.
  - Interaction: card lift 2px + border `burgundy/40` on hover, press state on the CTA, image fade-in on load (same `reveal-img` class).
- `src/components/CtaCard.tsx` and `src/components/CtaCardList.tsx`
  - Replace usage on HomePage with `EditorialLink`. Keep files only if another route imports them; otherwise delete both files and remove `src/data/ctaItems.ts` if unused after changes. Verify with grep before deleting.

### Pages
- `src/pages/HomePage.tsx` (largest change)
  - One featured slot only: the hero. Do not repeat a second `ProgramFeatured` in the "Open programs" section (that would be two large cards in a row and would re-create the monotony).
  - Hero: split into headline block and featured block
    - Headline: `h1` in `text-display` with Fraunces, short paragraph, and one primary CTA `Browse open programs` pointing to `/programs`.
    - Featured block: `ProgramFeatured` with `ThreeNodeMotif variant="backdrop"` behind it.
    - Keep the "Next session" label from `NetworkMark` and the `settleHero` animation as-is (respect reduced motion).
  - Open programs section: after the hero, list every open program not already shown in the hero with `ProgramRow`. Use the session date or venue as the row's secondary line. If there is at least one more, show a `View all programs` link.
  - Replace "More from AmalLink" section with:
    - `EditorialLink variant="large"` -> Programs, `actionText="Browse open programs"`, `count={openPrograms.length || null}`.
    - `EditorialLink variant="small"` -> News, `actionText="Read community news"`.
  - Add one "dark CTA block" (burgundy-deep background, paper text) with `ThreeNodeMotif variant="backdrop"` and a short real sentence plus `Browse open programs`. Place it after the open programs section.
  - Keep loading, error, empty states. Replace spinner in the featured slot and the "Open programs" block with the breathing 3-node mark (reduced motion snaps to a static mark). Do not keep two spinners on screen at once.
- `src/pages/ProgramsPage.tsx`
  - Header unchanged structure but tighten spacing.
  - Under "Open for registration": one `ProgramFeatured` for the first open program, then `ProgramCard` grid for the rest. If only one open program, no grid. (This page is the full catalogue, so a featured card here is the page's focal point and does not compete with a hero.)
  - Under "Completed programs": `ProgramRow` list instead of card grid, because completed programs are reference material and should not compete visually.
  - Loading uses the breathing mark in place of the spinner.
- `src/pages/NewsPage.tsx`
  - Keep the empty state. Restyle surface to `paper-deep` and add the motif as a small `ThreeNodeMotif variant="mark"` above the heading. No invented news items.
- `src/pages/RegisterPage.tsx`
  - Keep logic unchanged. Apply token updates only (surface, radius, CTA styles) if the redesign touches shared classes. Do not restructure the form.
- `src/components/PublicLayout.tsx`
  - Header: wordmark uses Fraunces, logo stays 40px. Keep the same nav items (no new pages).
  - Footer: dark surface `burgundy-deep` with `paper` text, motif mark once, keep the same nav items. Check contrast at the dark surface before shipping.
- `src/components/AppStatus.tsx`, `src/components/SplashScreen.tsx`, `src/components/AmalChat.tsx`
  - Leave logic intact. Only update to the new radius/surface tokens if a class they share changes; do not move the chat launcher or rework its behaviour.
  - The chat panel transition and typing dots stay as they are (D11). Adopt the shared press class on the chat toggle and send button only if it does not change their existing states.

### Data type
- `src/types/program.ts`
  - Add `heroImageDataUrl?: string;` with a comment `// Optional 16:9 image; when missing, cards use imageDataUrl poster fallback.`
- No Firestore changes are required for reads. The admin app is out of scope. New UI must render correctly when the field is missing.

## Layout and styling rules for the implementer

- Palette limit: paper, paper-deep, paper-edge (neutrals), burgundy/deep/wash (core), forest/accent-wash (accent). No new hues, no gradients, no glow.
- Radius: one system value per role (`radius-frame` for feature surface, `radius-card` for cards, `radius-control` for controls). Do not make controls pills except the existing chat launcher.
- Shadow: only on the featured surface and one modal/banner. Nothing else floats.
- Section rhythm (RHYTHM 3): every section must not use "centred title + subtitle + identical grid". Vary the composition across hero, featured, row list, dark CTA block, editorial links.
- Remove any decorative `→` arrows if added; none are required.
- Copy: no em dash `—`, no buzzwords. CTA labels must stay specific (`Browse open programs`, `Register for this program`, `Open Drive folder`).
- Motion: implement the table above exactly. No extra animation, no library, no scroll observer. Every new transition class is covered by the reduced-motion block, and every image that animates keeps `width`/`height` (R-40) so the fade never causes layout shift.

## Out of scope

- Admin app changes to upload `heroImageDataUrl`.
- New routes or nav items.
- Dark mode toggle.
- Changing registration form logic or email service.
- Removing the chat, splash, or PWA setup.
- Scroll-triggered reveals, parallax, pinned sections, and any animation library.

## Risks

- **Missing hero images:** legacy data will show fallback posters. Acceptable; verify on the first render that the fallback keeps aspect ratio and does not overflow on mobile.
- **Object-cover crop on poster images:** only applied when `heroImageDataUrl` exists, because that is the only field assumed safe to crop.
- **Completed programs visual weight:** moving them to `ProgramRow` reduces emphasis intentionally; verify the `Open Drive folder` link is still visible and keyboard reachable.
- **Double hero:** the plan now keeps featured only on Home's hero. Verify Home does not render a second large card, or the RHYTHM win is lost.
- **Hover on touch:** image zoom and lift must not stick on tap. Use `@media (hover: hover)` for hover-only motion, and keep `:active` as the touch affordance.
- **Motion dose:** if more than the listed eight motions appear, the MOTION 2 claim becomes false; audit before delivery.

## Validation

- Run `npm run build` (and `npm run dev` if possible). Confirm TypeScript passes.
- Keyboard walk: Tab through header, hero, featured, grid, rows, dark CTA, editorial links, footer. Escape closes chat and the register image/QR dialogs.
- Responsive checks: 320px, 768px, 1280px. No horizontal overflow, no clipped text, tap targets at least 44px.
- Contrast spot-check:
  - `ink` on `paper`
  - `paper` on `burgundy-deep`
  - `burgundy` on `paper`
  - `accent` on `accent-wash`
- Motion check:
  - Hover featured image -> zooms 1.03; card lifts 2px; no other element moves.
  - Hover/tap a row -> background and underline change, list does not shift.
  - Press any CTA -> 1px press, colour shift; disabled controls do not animate.
  - Load Home -> breathing mark shows while loading, stops when data arrives; no spinner remains.
  - Two open programs -> one featured, one row, no second large card.
- Reduced motion: enable OS reduced motion and confirm hero settle, image fade, zoom, and lift are gone, breathing mark is static, and the page still reads.
- States: force the HomePage loading, error, and empty states and confirm the message says what failed and what to do next.
- Compare with the antislop Delivery Gate and the antislop-ui checklist before delivery.

## Ordered task list

1. Add `heroImageDataUrl` to `src/types/program.ts`.
2. Restyle shared tokens in `src/index.css`: surfaces, radii, motion utility classes (`is-interactive`, `press`, `zoom-frame`, `reveal-img`, `breath-node`), light-only comment; confirm reduced-motion coverage.
3. Extend / add `src/components/ThreeNodeMotif.tsx` (or add `variant` and `animate` props to `NetworkMark`).
4. Build `ProgramFeatured.tsx`, `ProgramRow.tsx`, `EditorialLink.tsx` with their hover/press/reveal classes.
5. Update `ProgramCard.tsx` to the compact card with cover or fallback image, ghost CTA, zoom/lift/reveal.
6. Rewrite `HomePage.tsx` sections: hero (only featured), open programs as rows, dark CTA, editorial links; breathing loading mark.
7. Update `ProgramsPage.tsx`: featured first, cards for the rest, row list for completed.
8. Restyle `PublicLayout.tsx` footer and header wordmark; keep nav identical.
9. Restyle `NewsPage.tsx` empty state with the motif mark.
10. Remove `CtaCard`, `CtaCardList`, `ctaItems` if unused after grep confirmation.
11. Run the build and the validation checklist including the motion check; prepare the Delivery Gate report.

## Open questions

- None blocking. `heroImageDataUrl` admin upload is out of scope and can be added later without touching this UI.
