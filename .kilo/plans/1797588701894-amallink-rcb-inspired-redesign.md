# AmalLink RCB-Inspired Redesign Plan

## Goal

Give AmalLink the composed, confident structure of rcb.com (dark chrome, full-bleed hero, image-led program grid, one strong accent on the main action) while keeping AmalLink's own identity so it is inspired, not copied.

Dialect: `antislop active: during (global preference)`.

## Design Read (locked)

> Reading this as: community program directory for volunteers and participants, in a warm editorial visual language with RCB's structured dark-shell and image-led grid, dial **ENERGY 2 / RHYTHM 3 / MOTION 2**.

Hard requirement (user): "inspired by rcb.com, but must not look like a copy." The result must pass the swap test: replace the wordmark and it still reads as AmalLink, not RCB.

## What we borrow from RCB, and what we leave behind

| RCB element | AmalLink borrow | AmalLink transformation (how it stops being a clone) |
|---|---|---|
| Dark top bar and dark footer | A dark `burgundy-deep` header bar and footer | AmalLink's own burgundy, not RCB black. Header holds the wordmark, nav, and the three-node mark. |
| Full-bleed hero with image and overlaid headline | Image-led hero block on Home | The hero already shows the featured program. Give it the full section width with the image as backdrop and a scrim, headline over it. |
| Category/image tile grid | Program grid on Programs page | AmalLink program tiles (not product categories). Real program images only, honest motif fallback. |
| Uppercase wide-tracked section labels | Section headers with a small label above the heading | Public Sans, a calmer label `text-sm font-semibold` (no wide-tracked uppercase "HOW IT WORKS" slop, R-06). The label states real content: "Open for registration", "Completed". |
| Announcement strip under the header | A slim online/offline status strip | Reuse `AppStatus`, restyle to sit on the dark bar. No invented promo text. |
| Promo strip and countdown block | Not borrowed | Would be fabricated urgency. Out of scope (R-38). |
| Logo mark, motorsport imagery, black/red palette, racing language | Not borrowed | These are RCB's identity and product content, not structure. |

Identity kept from AmalLink: paper `#FAF6EF`, burgundy `#7A1E3A` / `burgundy-deep #5E132C`, forest accent `#1E5E3A`, Fraunces display + Public Sans body, the three-node motif, the editorial voice. The dark shell uses burgundy-deep, so the page still reads warm, not motorsport-black.

## Locked decisions

| # | Decision | Source |
|---|----------|--------|
| D1 | Structure only: dark burgundy-deep header/footer, full-bleed hero, image-led program grid. Keep palette, type, and motive. No RCB colors, uppercase labels, promo strips, or counts. | User Q1 = "Structure only, own palette and type" |
| D2 | Cards reflow only. Keep `ProgramFeatured`, `ProgramCard`, `ProgramRow` and their three-image logic (cover, poster, motif fallback). Change proportions, radii, and CTA styling to fit the grid. No rewrite of the image pipeline. | User Q2 = "Reflow only, keep image logic" |
| D3 | Keep the current two buckets on Programs: Open for registration, Completed. No invented category tiles. Home keeps its "also open" list and the "Keep exploring" links. | User Q3 = "Keep current buckets" |
| D4 | Light theme, one dark surface family (burgundy-deep). No theme toggle (R-21 has no trigger since the product has no dark-mode reason, and the paper base is brand). | Existing `index.css` note |
| D5 | MOTION 2: interaction motion only (hover, press, image fade, one hero settle, breathing mark only while loading). No parallax, no scroll reveal, no decorative loops. | Existing motion rules |
| D6 | No new pages, no new nav items, no invented stats, testimonials, or counts. Loading, empty, and error states stay (R-27) and adopt the new surfaces. | antislop core |

## Dark surface tokens (one new family, no new hue)

Add to `src/index.css` `@theme`:

- `--color-ink-strong: #2a2124;` reuse `ink` as the dark base for the header if burgundy-deep is too red at small sizes. Default: use `burgundy-deep` for header and footer, `ink` only if the header nav contrast check fails.
- No new hue. The dark shell is `burgundy-deep` with `paper` text and `paper/70` muted text.

Contrast checks to confirm before shipping (R-25, R-35):

- `paper` text on `burgundy-deep` (header nav, footer): must be >= 4.5:1.
- `paper/70` muted text on `burgundy-deep`: verify with the contrast script; if it fails, use `paper-deep` or a solid lighter tint, not opacity, which shifts the actual color unpredictably.
- `paper` on a hero image scrim: text sits on a solid `burgundy-deep/70` scrim, not directly on the image. Check the worst spot (R-25).

## File changes

### 1. `src/index.css`

- Keep all existing tokens. Add a `--color-on-dark` token (`#FAF6EF`) and `--color-on-dark-soft` (a solid verified color, not opacity) so header/footer text is explicit and checkable.
- Add utilities for the dark surfaces: `.surface-dark { background: var(--color-burgundy-deep); color: var(--color-on-dark); }` and a `.surface-dark a[href]`, `.surface-dark button` cursor already covered by the base layer.
- Add a `.hero-scrim` class: a `linear-gradient` from `burgundy-deep/80` at the text side to `transparent`, used only on the hero image. Reason (R-01): a gradient that guarantees AA text over a photo is a hierarchy/readability function, not decoration. Record this reason in a comment.
- Keep the focus ring; on dark surfaces change the focus color to `paper` so it stays visible (3:1 against burgundy-deep). Add a `.surface-dark :focus-visible` rule.
- Keep the reduced-motion block; no new loops.

### 2. `src/components/PublicLayout.tsx`

- Header: switch from `bg-paper border-paper-edge` to `surface-dark` (burgundy-deep, paper text). Keep sticky, keep `min-h-16`/`lg:min-h-20`, keep the same nav items (Home, Programs, News). Wordmark text becomes `text-paper`; logo image gets a small paper circle pad so it stays legible on dark.
- Active nav state: `text-paper` with a `border-b-2 border-paper` underline or a `bg-paper/10` pill. Pick one and document it.
- `AppStatus` offline strip: style as `bg-paper-deep text-ink` inside the dark header so it still reads as a status, not a promo (R-09: real state).
- Footer: already burgundy-deep. Bring it in line with the header (`surface-dark`), keep the motif backdrop, keep footer nav.
- Mobile bottom nav: keep `bg-paper`, but the active indicator uses the same accent as the header so the chrome feels like one system.
- Skip link: `bg-paper text-burgundy-deep` so it is visible against the dark bar.

### 3. `src/pages/HomePage.tsx`

Restructure sections so the page reads with RCB's hierarchy, not its template:

1. **Hero (full width, image-led).** Keep the existing featured-program slot but make it the hero:
   - A full-bleed section under the header. If the featured program has `heroImageDataUrl`, render the image as a `width=100%; height` sized `<img>` with `fetchpriority="high"`, not lazy (R-40), with a `hero-scrim` over it. If it has `imageDataUrl` only, use the `paper-deep` poster panel as now (no scrim, no crop). If neither, use the motif backdrop on `paper-deep`.
   - Headline (`h1`, `text-display`, `text-paper` on dark) sits over the scrim on the left; the register CTA sits below it. Keep the current headline copy and CTA copy (`Browse open programs`, `Register for this program`); do not adopt RCB's copy.
   - Keep the `settleHero` WAAPI fade, guarded by reduced motion.
   - Loading, error, empty states render in the hero slot as now, but on the new surface.
2. **Also open for registration.** Keep the `ProgramRow` list. Add a small section label (`Public Sans`, `text-sm font-semibold`, `text-accent` or `text-burgundy`) above the `h2`, e.g. "More sessions". Label text must be real (derived from the data: "N more programs open" or "More sessions"), not decorative.
3. **Keep exploring.** Keep the `EditorialLink` large/small pair. Restyle the large link as an image-less dark tile or paper tile with a strong border; do not turn it into a third giant card.
4. **Dark CTA block.** Keep the existing burgundy-deep "Joining takes one form" block; it already matches the RCB dark-footer rhythm and closes the page.
5. Remove nothing that carries content. Do not add a "trusted by" bar, a stat row, or a fake testimonial (R-17, R-18, R-38).

### 4. `src/pages/ProgramsPage.tsx`

- Header: add the same small label above the `h1` ("Programs"), keep the paragraph.
- **Open for registration:** keep the featured card as the page's focal point (image-led). Below it, the remaining open programs become the **image-led grid**. On learning widths:
  - Mobile: single column.
  - `sm` (>= 640): 2 columns.
  - `xl` (>= 1280): 3 columns.
  - Each grid cell is a `ProgramCard` reflowed to be image-first.
- **Completed programs:** keep the `ProgramRow` list (reference material stays quieter).
- Loading, empty, no-open-but-completed, and error states keep their current structure but adopt the new surfaces.
- No category tiles. The two buckets are the categories.

### 5. `src/components/ProgramCard.tsx` (reflow only)

- Image wrapper: keep the cover/poster/fallback logic exactly. Change proportions:
  - Cover: `aspect-[16/9]`, `object-cover`, zoom on pointer hover only (`@media (hover: hover)`), already implemented.
  - Poster: keep `object-contain` inside `paper-deep`, no zoom.
  - No change to `width`/`height`/`fetchPriority`/`useImageReveal`.
- Card shell: keep `rounded-card`; raise to `rounded-frame` on `xl` only if the grid cell is large enough. Keep `is-lift` and the border.
- Status chip: keep the text and the `accent-wash`/`paper-edge` treatment. It is functional (real status), so it stays (R-09).
- CTA: keep the burgundy primary for open, burgundy ghost for view-all, plain disabled for closed. No pill buttons.
- Notes: keep truncation; on the grid, move notes under the CTA or cut them to a single line. Decide one and record it.

### 6. `src/components/ProgramFeatured.tsx` (reflow only)

- Used twice: Home hero and Programs focal card. Keep all image logic.
- Add an optional `variant: 'hero' | 'card'` prop (default `'card'`):
  - `hero`: wider text column, larger `h2`/title, CTA on the text side, works with the Home hero scrim.
  - `card`: current layout.
- Keep the three-state CTA logic (Drive, closed, register, view all).

### 7. `src/components/ProgramRow.tsx`, `src/components/EditorialLink.tsx`

- Only token/surface alignment (radius, borders, focus ring on paper). No structural change.

### 8. `src/pages/NewsPage.tsx`, `src/pages/RegisterPage.tsx`

- News empty state: adopt the new section header label style. Keep the motif.
- Register page: the registration form is a conversion surface, so keep it on `paper`. Only align the section header label style and the button radii. Do not restructure the form (logic untouched).

### 9. Possible shared helper (optional, only if duplication is real)

- If Home and Programs both need the same section-label component, add `src/components/SectionLabel.tsx` with `{ children }` returning `<p class="text-sm font-semibold">{children}</p>`. Add only if both pages use it; otherwise inline.

## Must-follow rules for the implementer

- Wordmark swap test (R-30, R-20): after building, cover the logo and confirm the page reads as AmalLink (paper texture, burgundy, motif, serif headline, editorial copy), not RCB.
- No RCB copy, no RCB colors, no uppercase wide-tracked labels, no racing/performance claims. Do not import RCB images.
- Real content only (R-17, R-18, R-38). No invented counts, categories, testimonials, or "trusted by".
- CTA labels stay specific (R-15): `Browse open programs`, `Register for this program`, `Open Drive folder`.
- No em dash `—` anywhere in new copy (R-02).
- Contrast: run every dark pairing through the antislop-human contrast checker before shipping (R-25). Paper on burgundy-deep, paper on scrim, focus ring on dark, muted dark text.
- Focus: every new dark surface keeps a visible focus indicator (R-32). Add `surface-dark :focus-visible { outline-color: paper }`.
- Mobile (R-03): header at 320px holds wordmark plus the existing mobile bottom nav; hero text does not overflow; grid collapses to single column; no horizontal scroll. Tap targets >= 44px.
- Media (R-40): the hero image is an `<img>` in the DOM with `width`, `height`, `fetchpriority="high"`, never lazy. Grid images keep `width`/`height` and lazy load.
- Motion (R-19): no new loops. Hover motion only under `@media (hover: hover)`. The press state is the touch affordance. Keep the reduced-motion block covering every new transition.

## Out of scope

- Admin upload of images or category fields.
- New routes, nav items, or a category filter.
- Any RCB imagery, palette, or promotional content.
- Dark mode toggle.
- Chat, splash, PWA, and registration logic.

## Risks

- **Looking like a clone:** the biggest risk. Mitigation: no RCB hue, no uppercase tracking, no promo strips, keep the motif and the serif headline, run the swap test.
- **Hero text contrast over a photo:** mitigated by a solid scrim plus a contrast check at the worst spot, not eyeballing.
- **Header dark bar competing with the Home hero:** the hero is a dark-scrim block right under a dark bar, which can read as a heavy top band. Mitigation: keep the header slim (`min-h-16`), and let the hero image carry most of the dark. Check at 320 and 1280.
- **Poster images in the hero:** a contained poster on a dark hero can look small and lost. Mitigation: the poster variant keeps the `paper-deep` panel, not a dark scrim, so text sits on paper.

## Validation

1. `npm run build` passes (TypeScript + Vite).
2. `npm run dev` and click through, recording each element (R-35):
   - Header nav Home, Programs, News each navigate.
   - Home hero register CTA goes to the register route.
   - Also-open rows navigate.
   - Keep-exploring links navigate.
   - Dark CTA browses to programs.
   - Footer links work.
   - Mobile bottom nav works.
   - Chat opens and closes with Escape.
   - Register image and QR dialogs open and close with Escape.
   - Console has no errors.
3. Responsive: 320, 640, 768, 1280. No horizontal overflow, hero text readable, grid stacks correctly across all three states (not a two-state squeeze).
4. Contrast: run the checker on every dark pairing and on the hero scrim; record the ratios.
5. Reduced motion: hero settle, zoom, lift, and fades are gone; breathing mark is static; the page still reads.
6. States: force Home loading, error, empty; Programs loading, empty, completed-only, error; Register loading, not found, closed, success.
7. Wordmark swap test: hide the logo and confirm the page reads as AmalLink.
8. Run the antislop Delivery Gate and the antislop-ui checklist; produce the PASS report with evidence.

## Ordered task list

1. Add dark tokens and utilities to `src/index.css` (`on-dark`, `on-dark-soft`, `surface-dark`, `hero-scrim`, dark focus). Verify contrast.
2. Restyle `PublicLayout.tsx` header, offline strip, and footer onto the dark surface; align mobile bottom nav.
3. Add the `hero` variant to `ProgramFeatured.tsx` (image logic unchanged).
4. Reflow `ProgramCard.tsx` for the image-led grid (proportions and surface only).
5. Rewrite Home sections: dark-shell rhythm, full-bleed image-led hero, "More sessions" label, keep-exploring tiles, dark CTA block. Keep all states.
6. Update Programs: label, image-led grid at 1/2/3 columns, completed rows.
7. Align News and Register headers and surfaces; no form logic change.
8. Run build, click-through, responsive, contrast, reduced-motion, and state checks.
9. Run the Delivery Gate; write the PASS report.

## Open questions

None blocking. Categories, new imagery, and an admin upload path are out of scope and can be layered onto this shell later without a redesign.
