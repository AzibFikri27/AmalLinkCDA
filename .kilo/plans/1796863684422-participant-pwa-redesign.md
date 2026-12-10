# AmalLink participant PWA: UI redesign plan

## Goal

Redesign the public participant surface of AmalLink so the installed PWA feels like a warm, community-run app for volunteers on a phone, while leaving the backend untouched.

**Scope lock:** UI only. No changes to `src/lib/firebase.ts`, `src/services/programService.ts`, `src/types/*.ts`, `firestore.rules`, `firebase.json`, `.env`, `package.json` dependencies, or the Firestore schema. `submitRegistration` and `fetchActivePrograms` keep their current signatures.

**Explicitly out of scope:** backend, data model, session-level registration, `dayOfWeek` / `time` / session list fields, new Firestore collections, service worker rules, PWA icon regeneration (icons already exist and are wired), copy rewrite.

## Decisions already made (do not reopen)

| Decision | Value | Source |
|---|---|---|
| Audience | Participants / volunteers on a phone, mobile-first | User |
| Visual language | Warm + community network, motivated by the logo (nodes + connected people) | User |
| Design Read | Participant page, warm community-network language, **ENERGY 2 / RHYTHM 2 / MOTION 2** | Derived from user choice |
| Program cadence | Weekly session, but `Program` data has none of that; only `eventDate` exists | User + code |
| Schedule display | Card shows `eventDate` under the label **"Next session"**. No claim of "weekly" anywhere in UI | User |
| Screens in scope | All public screens: Home, Programs, News, header, footer, mobile bottom nav, program card, registration modal. Fix the double-fetch in `HomePage` as part of this | User |
| Palette | Keep burgundy + brand green, but recalibrate: green becomes a true single accent, burgundy is the brand base, sand/cream is the paper | User |
| Typeface | Display **Fraunces**, body **Public Sans** (Google Fonts, self-hosted through the bundler) | User |
| Hero | The next-session program card is the hero focal point. Zero programs = real empty state in the same hero slot | User |
| Bottom nav | 3 tabs (Home, Programs, News), custom line-drawn icons, labels always visible, active indicator. Keep current safe-area padding | User |
| Copy | **KEEP existing copy.** No rewrite of headlines, CTA labels, error text, or descriptions | User |
| Card date label | Change `Date` / `Date:` to **"Next session"** (data label, not marketing copy) | User |

## Constraints to respect inside the redesign

- **Copy is frozen.** Do not "improve" `Register for this program`, `Browse open programs`, `View all programs`, `Retry loading`, `Done`, `Find and join community programs near you.`, `Registration open`, `No programs are open right now`, etc. The only copy changes allowed are the two data labels listed (`Date` -> `Next session`, and removal of duplicated "Date" in the modal header if needed for layout).
- **No fabricated content.** No invented day-of-week, time, participant counts, testimonials, or statistics. Do not claim "weekly" in UI text.
- **No internal data exposed.** `targetBudget` currently renders on `ProgramsPage` ("Target budget RM ..."). Remove it from the public view as part of the redesign. It is PIC/internal data and it breaks R-38. Keep it in the service and type untouched.
- **Do not touch `src/data/ctaItems.ts` images.** They are live Unsplash URLs already cached by the service worker.
- **No new npm dependencies.** Use Tailwind v4 tokens and inline SVG only.
- **No patch scripts.** All edits happen in source files (R-33).

## Design system (single source of truth)

All tokens go into `src/index.css` inside the existing `@theme` block. Replace the current tokens; do not keep two palettes.

### Color

```css
/* Paper and ink */
--color-paper: #faf6ef;        /* main surface, warmer than current sand */
--color-paper-deep: #f2eadc;   /* cards, subtle panels */
--color-paper-edge: #e6dac7;   /* hairline borders */
--color-ink: #2a2124;          /* body, headings */
--color-ink-soft: #5b4e52;     /* secondary text, must pass 4.5:1 on paper */
--color-ink-mute: #6f6266;     /* labels, helper */

/* Brand */
--color-burgundy: #7a1e3a;     /* brand base, primary CTA, active nav */
--color-burgundy-deep: #5e132c;/* CTA hover, headings on paper */
--color-burgundy-wash: #fbeef1;/* focus rings accessory, error surface */

/* Accent (one job: what is open and where to look next) */
--color-accent: #1e5e3a;       /* single accent, used only for status + one line */
--color-accent-wash: #e8f2ea;
```

Rules for using accent:
- `accent` is used on the status chip ("Registration open"), the "Next session" dot marker, and one short rule under the hero card title. Nothing else.
- No green on nav, buttons, body text, or footer.

### Typography

```css
--font-display: "Fraunces", "Georgia", serif;
--font-sans: "Public Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
```

Self-host via `@fontsource/fraunces` and `@fontsource/public-sans` is one option, but those add dependencies. Alternative that keeps dependencies flat: load through the existing bundler with the Google Fonts CSS in `index.html` using `<link rel="preconnect">` + one stylesheet, `display=swap`, and only the weights used (Fraunces 500/600 axis soft; Public Sans 400/500/600/700). Pick the `index.html` route so `package.json` stays unchanged.

Type scale (fluid, clamp so mobile is not a shrunken desktop):
- Display H1: `clamp(2.4rem, 7vw, 4rem)`, Fraunces 600, line-height 1.02, tracking `-0.01em`.
- Section H2: `clamp(1.5rem, 3.4vw, 2rem)`, Fraunces 600.
- Card title: `1.375rem` on mobile, `1.5rem` at `sm`, Fraunces 600.
- Body: `1rem` / 1.65, Public Sans 400.
- Label (status, meta): `0.8125rem`, Public Sans 600, no uppercase tracking (do not reintroduce the "Your Contact Information" caps pattern, R-06).

### Radii and elevation

- `--radius-frame: 1.5rem` for hero and modal.
- `--radius-card: 1rem` for cards and inputs.
- `--radius-control: 0.75rem` for buttons and chips.
- Elevation: one shadow token only, used on the hero card and the modal. Cards and nav sit flat.

### Motion (MOTION 2)

- Transitions on hover and focus only. No scroll reveal, no parallax, no entrance animation. Rationale: ENERGY 2 in a public-service context means motion guides attention, not decoration. Write this reason as one comment above the motion token block.
- All non-essential motion wrapped by the existing `prefers-reduced-motion` block.
- One state transition allowed: the nav active indicator (a burgundy 3px bar that slides between tabs with a `transform` transition). If sliding is awkward to implement, use a static active bar. Do not add extra motion to hit a dial.
- No tracking of scroll for sticky bar resizing. Header stays calm.

## Identity motif

The logo (three connected people in a node network) is the identity. Use it in exactly two places:
1. Header logo, unchanged.
2. Hero: a small custom SVG (drawn explicitly in `HeroNextSession.tsx`) of three overlapping person-dots connected by two short lines, placed to the left of the "Next session" line inside the hero card. It is small (about 32px) and monochrome burgundy. Purpose: ties the hero to the brand without a background grid or a stock pattern (R-07).

Do not repeat this motif in the footer, nav, cards, or empty states.

## Screen plans

### Shell: `src/components/PublicLayout.tsx`

- Keep landmarks, skip link, `header`, `main id="main-content"`, `footer`, mobile bottom `nav`, and the `main` bottom padding that reserves space for the nav. Do not remove the `pb-[calc(4.75rem+env(safe-area-inset-bottom))]`.
- Header: `bg-paper`, hairline `border-b border-paper-edge`, `backdrop-filter` NOT used (R-10 dose cap kept for 1 element only, the mobile nav upgrade toast below).
- Wordmark: Public Sans 700 "Amal" burgundy + "Link" accent? No. Keep both in burgundy (the logo SVG already carries the green). Removing green from the wordmark reduces accent spread.
- Desktop nav: keep 3 links, replace the underline look with a clean text link, active in burgundy deep, hover `bg-paper-deep`.
- Custom nav icons: replace the current Lucide-style `path` set. Draw three hand-rolled 20x20 icons in a 24 viewBox with 1.7 stroke: a rounded house (Home), a 3-node connected triangle inside a circle (Programs, echoes logo), a folded paper sheet (News). Keep the paths simple, no library art.
- Mobile bottom nav: `bg-paper`, hairline top border, grid-cols-3, `min-h-[4.5rem]`, safe-area bottom. Active tab: burgundy text + 3px burgundy bar at the top edge of the tab. Inactive: `text-ink-soft`. Labels always visible. Icon `aria-hidden`. Keep `aria-label="Mobile navigation"`.
- Footer: single row, one logo, one line, one nav group on mobile. No 4-column template (R-05). Keep copy exactly as now.

### HomePage (`src/pages/HomePage.tsx`)

Fix the double-fetch first:
- Remove the duplicate `useEffect` that calls `fetchActivePrograms` separately. Keep one fetch path, reuse the existing `loadPrograms` callback, and ensure the "Try again" button and the initial load both use it. Preserve the mounted guard.
- All loading, error, and empty states must remain. Do not drop them. Keep their existing copy exactly ("Programs could not be loaded", "Try again", "No programs are open right now", "Check program availability").

Layout:
1. Hero section: `bg-paper`. Two-column at `lg` (left text block, right next-session card), stacked on mobile with the next-session card first (because participants on a phone want the actionable thing first). Hero text block: keep H1 copy exactly, keep the subheadline exactly, keep the CTA `Browse open programs` as the single burgundy pill. The hero card is the focal point when data exists.
   - When `loading`: the hero card slot shows the same loading state, visually styled to occupy the same aspect (no layout shift).
   - When `error`: the existing error panel renders inside the hero card slot with the "Try again" button.
   - When `activePrograms.length === 0` and not loading/error: hero card slot renders the existing empty state, as is.
   - When data exists: hero card shows the **first** program only (not all three). Title, venue, `Next session` label with `eventDate`, a status chip (`Registration open`), and the CTA `Register for this program` linking to `/programs`. Reuse the existing icon-less card until the new `ProgramCard` is ready.
2. "Open programs" section: reuse the new `ProgramCard` grid for the remaining programs. Keep the H2 copy exactly and the "View all programs" link copy exactly. On mobile use a one-column list; on `md` two columns; on `xl` three. The first program is omitted from this grid on Home because it is already the hero.
3. "More from AmalLink": keep the section and `CtaCardList`. Restyle only through the new tokens. Keep the two CTA cards' copy as-is.

Do not add testimonials, logo bars, fake stats, FAQs, or "how it works" (R-05, R-18, R-28).

### ProgramsPage (`src/pages/ProgramsPage.tsx`)

- Keep the H1 and intro copy exactly.
- Keep loading, error, empty, and list states with their copy exactly (`Unable to display programs`, `Retry loading`, `No active programs right now`, `Refresh list`).
- Remove the "Target budget" `<dt>/<dd>` pair. Do not render `formatBudget` output anywhere on the public page. Leave `formatBudget` in the service untouched. Remove the unused import only if the build flags it.
- Replace the current inline card markup with the new `<ProgramCard>` component so Programs and Home share one card. Card date label uses **"Next session"** instead of "Date".
- Add an optional sorting control only if data allows it without new fields. Do not add filtering by category, date, or status: no such fields exist, and inventing filters would be dead controls (R-26).
- Grid: one column on mobile, `md:grid-cols-2`, `xl:grid-cols-3`. Do not use the "bento" mosaic.

### ProgramCard (`src/components/ProgramCard.tsx`, new file)

Props: `{ program: Program; priority?: boolean }`.

Structure:
- `<article>` card with `rounded-card`, `bg-paper-deep`, hairline border. No shadow.
- Optional image block (`program.imageDataUrl`), `aspect-[16/9]`, `img loading="lazy" width="1000" height="563"` as now. When `priority` is true (Home hero), the image must be eager with `fetchpriority="high"` per R-40. Add a props-driven branch, do not create a second card component.
- Status chip: a single small pill using `accent` tokens, text `Registration open` (copy kept). It is the only place green is used on the card besides the `Next session` dot.
- Title: `<h3>` when inside a section that already has an `<h2>`, `<h2>` on ProgramsPage where the page has an `<h1>`. Pass a prop `titleAs?: 'h2' | 'h3'` to satisfy heading-order (R-39).
- Meta list: `<dl>` with two rows:
  - `Next session` + `formatEventDate(program.eventDate)`; render only when a date exists.
  - `Venue` + `venueName` (and `venueAddress` when present); render only when present.
- CTA row:
  - On Home: `<Link to="/programs">Register for this program</Link>` styled as a burgundy full-width button.
  - On Programs: a `<button type="button" onClick=...>Register</button>` that opens the modal, styled the same.
  - The card cannot be the clickable wrapper on Programs because it hosts a button that opens a modal. On Home the whole card is not a link either, because the CTA is the single action. Both approaches avoid nested interactive elements (R-39).
- Focus: the CTA gets the global `:focus-visible` ring. No `outline: none`.

Do not add a "colored left stripe" or a top color band (R-01, R-05).

### NewsPage (`src/pages/NewsPage.tsx`)

- Keep H1 and intro copy exactly.
- Keep empty state copy and the `Browse programs` link exactly.
- Restyle only: no cards on cards, hairline container, generous whitespace. Do not invent news items, dates, or authors (R-38). If news will never exist, that is a different product decision and is out of scope here.

### RegistrationModal (`src/components/RegistrationModal.tsx`)

Behaviour is not redesigned: the fetch, submit, validation, focus trap, Escape-to-close, and success state stay. Only visual tokens change, and a few rules must be fixed:

- Remove the uppercase tracked section headers `Your Contact Information` and `Program Requirements` (R-06). Keep the words, drop the `uppercase tracking-wider` treatment. Use display font 600 at 1rem with 1.5 line.
- Keep all labels, placeholders, required markers, and validation messages exactly as they are. Do not change copy.
- Inputs: `rounded-card`, `border-paper-edge`, `bg-white`, focus ring uses the burgundy token. The `min-h-[44px]` stays. The textarea keeps its non-min-height and reflows.
- Header: date and venue rows get the **`Next session`** label where the current modal says `Date:`. Venue label stays `Venue:`.
- Sticky action bar keeps its layout, but uses `bg-paper` and a hairline top border. Buttons restyled with the new tokens, semantics unchanged.
- Success block keeps its copy and the green check circle. That success circle is allowed to use `accent` (it is a real success state, not decoration).
- Close button keeps `aria-label="Close registration dialog"` and its 44px target.
- Delete the five decorative JSX comments (`{/* Header */}`, `{/* Content */}`, `{/* Standard contact fields */}`, `{/* Dynamic program questions */}`, `{/* Actions */}`) per antislop-code. Do not touch any other code or comment.

### AppStatus (`src/components/AppStatus.tsx`)

- Keep the offline banner and the update toast. Restyle with the new tokens.
- The update toast is the **one** element allowed a `backdrop-filter` (R-10 dose cap). Everything else is opaque.
- Keep both buttons and `updateServiceWorker(true)` wiring.

### CtaCard / CtaCardList

- Restyle only. Keep `item.title`, `item.description`, `item.actionText` and route behaviour exactly. Remove the `group-hover:scale-[1.02]` zoom on the image if it feels like template motion; replacing it with a subtle border color change keeps MOTION 2 honest. Either is acceptable, but pick one and keep it consistent.
- Keep `width`/`height` and `loading="lazy"` on the images.

### index.css

- Replace the `@theme` block with the tokens above.
- Keep the `cursor: pointer` base layer exactly as is (it already satisfies R-39).
- Keep `:focus-visible` global outline, but switch its color to `--color-burgundy` and ensure it passes 3:1 against paper and against burgundy CTA. Verify with the contrast checker (see Validation).
- Keep the `prefers-reduced-motion` block.
- Add a single comment block above the motion tokens stating the MOTION 2 rationale (one line: motion is nav affordance only).
- Do not remove or rewrite the `body` background; point it at the new paper token.

### index.html

- Keep `lang`, `<title>`, description, theme-color, apple meta, icon links.
- Add Google Fonts preconnect and the Fraunces + Public Sans stylesheet link. Theme-color meta must change from `#F7F4EE` to the new `--color-paper` value (`#faf6ef`) so Android's PWA toolbar matches.
- Do not add `user-scalable=no`.

### vite.config.ts and pwa-assets.config.ts

- Update `theme_color` and `background_color` in the manifest to `#faf6ef` so the PWA splash matches. Nothing else changes. Do not touch workbox, runtime caching, or icon lists.
- `pwa-assets.config.ts`: update the background constant to `#faf6ef` so future icon regenerations match. Do not regenerate icons in this task.

## Implementation order

1. `src/index.css`: new tokens, global tweaks. Verify the app still boots (`npm run dev`).
2. `index.html`: fonts and theme-color.
3. `src/components/PublicLayout.tsx`: header, nav icons, bottom nav active state, footer.
4. `src/components/ProgramCard.tsx`: new shared card.
5. `src/pages/HomePage.tsx`: fix double fetch, hero next-session card, remaining grid, keep all states.
6. `src/pages/ProgramsPage.tsx`: use `ProgramCard`, remove target budget, keep all states.
7. `src/pages/NewsPage.tsx`: tokens only.
8. `src/components/RegistrationModal.tsx`: tokens, heading casing, `Next session` label, comment cleanup.
9. `src/components/AppStatus.tsx` and `CtaCard`/`CtaCardList`: tokens.
10. `vite.config.ts` + `pwa-assets.config.ts`: manifest colors.
11. Run `npm run build` and `npm run preview`.

## Risks and how the plan handles them

| Risk | Handling |
|---|---|
| Google Fonts blocked offline in an installed PWA | Fonts are cached by the browser after first load; the sans fallback stack is system fonts. Do not add a custom service-worker rule. Note this in the follow-up if the owner sees font flashes offline. |
| Hero empty state and loading state push layout | Both occupy the same reserved aspect-ratio box in the hero slot so CLS stays stable. |
| `ProgramCard` used in two CTAs (link vs button) | `action` prop decides which element renders; never nested. |
| Removing target budget breaks a PIC expectation | It is internal data on a public screen. Flagged to the owner in this plan; if the owner later wants it, it returns as a separate decision. |
| Frozen copy conflicts with R-15/R-16 | Owner decision, logged as an override. The redesign does not make copy worse; it leaves it as is. |
| Green accent creeping back | Accent is only allowed in the status chip, hero dot, success check, and one hero rule. Any new green usage is a review failure. |

## Validation plan (R-35, Delivery Gate)

1. `npm run build` passes with no TypeScript errors. Then `npm run dev` and click through:
   - `/` loads with no console errors.
   - Hero card renders the first program; open programs grid renders the rest; "View all programs" navigates to `/programs`.
   - With network throttled to offline: offline banner appears. With the list failing, the error panel and "Try again" appear and work.
   - Empty data path: temporarily point Firestore query to a filter that yields zero docs locally, or mock the service in a throwaway local check (do not commit the mock). Confirm the empty state renders in the hero slot.
   - `/programs`: loading, error, empty, and list states render. Clicking `Register` on a card opens the modal. `Escape` closes. Tab cycles inside the modal. Submit empty form shows validation. Successful submit shows `Registration Confirmed`.
   - `/news` renders empty state and the `Browse programs` link works.
   - Bottom nav on a 375px viewport: 3 tabs, active bar moves, no horizontal overflow, last content item reachable above the bar.
2. Contrast: run the shipped checker for every new pairing, at minimum:
   - `ink-soft` on `paper` (target >= 4.5:1)
   - `ink-mute` on `paper` (>= 4.5:1)
   - `burgundy` on `paper` (>= 4.5:1 for text, 3:1 for the CTA boundary)
   - White on `burgundy` (>= 4.5:1)
   - `accent` on `accent-wash` (>= 4.5:1)
   Switch the checker path to `C:\Users\azibf\Desktop\AKASE\New folder\AmalLink_User\AmalLinkCDA\.agents\skills\antislop-human\contrast-check.py` and run each pair.
3. Keyboard-only pass: header links, bottom nav, hero CTA, card CTAs, modal fields and buttons, footer links, update toast buttons. Focus ring visible at every stop, both on paper and on burgundy.
4. Reduced motion: enable `prefers-reduced-motion`, confirm no transition runs (the nav indicator becomes instant, not animated).
5. Mobile widths 375, 414, 768, 1024, 1280: no horizontal scroll, no clipping, tablet width renders the two-column grid with intent (not a stretched stack).
6. Report the click-through element by element in the implementation summary (R-35 requires the list).

## Delivery Gate to report after implementation

Report PASS lines for at least: R-02 (no em dash introduced), R-03, R-17 (target budget removed, no new numbers), R-23, R-24, R-26, R-27, R-29 (2 cores + 1 accent), R-32, R-34 (no theme toggle shipped; light theme chosen deliberately with reason), R-35, R-36, R-37 (direction: warm community, dial 2/2/2), R-38, R-39, R-40. Any FAIL is fixed before delivery.

## Known overrides to record in the final report

- **R-15 / R-16 override:** CTA copy remains generic ("Browse open programs", "Register", "View all programs") by owner decision. Record as a standing override, not a defect.
- **No dark mode:** the app ships light-only because the product is a warm community paper surface and there is no brand reason for a dark variant. This is a deliberate choice (R-21), not deferred work. If the owner later asks for dark mode, it is a separate task with full token work.
