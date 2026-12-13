# Bootstrap Splash Plan

antislop active: during (session override).

## Goal

Show a brief bootstrap splash on cold load of the AmalLink PWA so the user never sees a blank paper while the app initializes. Splash disappears when React has painted the first route and the programs prefetch has resolved (success or failure), capped at 2.5s. Then the hero settles in. This is a small, focused feature. No new dependencies, no new routes, no SW changes, no CSP changes.

## Decisions (already agreed)

- **Mode:** DURING (apply antislop rules while planning and building). Run the Delivery Gate before handoff.
- **Type:** Bootstrap splash, not launch screen, not onboarding.
- **Trigger:** Cold load only. Route navigation after mount does not re-show it. Every reload shows it again.
- **Dismiss:** `app ready` (first route painted) AND `programs prefetch settled` (success or failure) OR hard cap at 2.5s. No dedicated splash error UI: if prefetch fails, the page's existing error state takes over.
- **Implementation:** React component only. No inline HTML in `index.html`. Users may briefly see paper before React mounts; acceptable trade-off.
- **Look:** The logo's three-people network mark redrawn as inline SVG strokes. Three node dots gently "breathe" (scale + opacity), and the connector lines draw in once. Paper background, wordmark `AmalLink` in Fraunces, tagline `Community programs and participation.` (reused from the footer). No spinner, no gradient, no glow.
- **Handoff:** Splash fades out 220ms. Hero card slides up + fades in 200ms after. Under `prefers-reduced-motion: reduce`, both snap.
- **A11y:** No focus trap. Splash is a `role="status"` live region with visually hidden text `AmalLink is getting ready.`. Skip-to-content link remains reachable. No Escape mechanism. Splash does not own focus.
- **Offline:** No Firestore persistence added. If Firebase is offline, prefetch fails fast and the page's own offline/error state handles it.
- **No SW/CSP changes.**
- **Dial:** ENERGY 2 / RHYTHM 2 / MOTION 2. Splash motion is a navigation affordance (tells the user "the app is initializing"), not decoration.

## Files to change

| File | Change |
|---|---|
| `src/index.css` | Add `@keyframes` for `splash-node` (breath) and `splash-hero-settle` (slide up 8px + fade). Both `motion-safe`-only (existing `prefers-reduced-motion` block already kills them, so no extra guard). |
| `src/components/SplashScreen.tsx` (new) | The splash markup + SVG mark + wordmark + tagline. Pure presentational. Props: `visible: boolean` and `onExited?: () => void`. Handles its own fade-out. |
| `src/hooks/useBootstrapReady.ts` (new) | Returns `{ ready, prefetched, error }`. Accepts the prefetch promise result. Sets `ready` when the first paint has happened AND prefetch settled, OR the 2.5s cap fires. |
| `src/main.tsx` | Create the prefetch promise at module scope: `const initialProgramsPromise = fetchActivePrograms().catch(err => { /* swallow, record for later */ })`. Mount `<App initialProgramsPromise={...} />`. |
| `src/App.tsx` | Accept `initialProgramsPromise`. Wire `useBootstrapReady`. Render `<SplashScreen visible={!ready} />` before `<PublicLayout>`. Pass the prefetched programs (or error) down to `HomePage` via context or prop so it does not re-fetch. |
| `src/pages/HomePage.tsx` | Accept optional `initialPrograms` / `initialError` prop. Skip the mount-time `loadPrograms()` when the prop is present. Use `initialPrograms` to seed state. Hero card gets `animate-[splash-hero-settle_200ms_ease-out_both]` only on the first render after splash exits; no animation on later renders or retries. |

If `App.tsx` prop-plumbing gets noisy, use a tiny `BootstrapContext` (`src/lib/bootstrap.ts` or inline in `App.tsx`) holding `{ prefetchedPrograms, prefetchError }`. Start with props; switch to context only if two+ pages need it. Keep it simple.

## Tasks (ordered)

1. **`src/index.css`**: add keyframes
   - `@keyframes splash-node { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(0.6); opacity: 0.55; } }` (for the three dots)
   - `@keyframes splash-hero-settle { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`
   - Register as Tailwind utility classes via arbitrary values in the component, or add named utilities. Keep them local. The existing `prefers-reduced-motion` block already shortens them to `0.01ms`.

2. **`src/hooks/useBootstrapReady.ts`**
   - Inputs: `{ prefetched: Promise<unknown> | null }`.
   - Behavior:
     - `paintDone` becomes true inside a `requestAnimationFrame` after mount.
     - `prefetchSettled` becomes true when `prefetched` resolves or rejects.
     - `timedOut` becomes true after 2500ms via `setTimeout`.
     - `ready = paintDone && (prefetchSettled || timedOut)`.
     - `ready` never flips back to false.
     - Cleanup clears the timer.

3. **`src/components/SplashScreen.tsx`**
   - Markup:
     ```
     <div role="status" aria-live="polite" data-visible={visible}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-paper px-6 text-center transition-opacity duration-200 ease-out data-[visible=false]:pointer-events-none data-[visible=false]:opacity-0 motion-reduce:transition-none">
       <SplashMark aria-hidden="true" />
       <div>
         <p className="font-display text-2xl text-burgundy sm:text-3xl">AmalLink</p>
         <p className="mt-1 text-sm text-ink-soft">Community programs and participation.</p>
       </div>
       <span className="sr-only">AmalLink is getting ready.</span>
     </div>
     ```
   - `SplashMark`: inline SVG 64x64, three circles + three connecting paths, stroke `currentColor` with `text-burgundy` on the outer container and `text-accent` on the middle dot (or all burgundy; pick one and write the one-line reason in a code comment). Each of the three circles gets `className="origin-center animate-[splash-node_1.4s_ease-in-out_infinite] motion-reduce:animate-none"` with `style={{ animationDelay: '0ms' | '160ms' | '320ms' }}`, staggered so the pattern reads as "three people awake together, not three spinners".
   - `onExited` callback fires after `transitionend` on opacity OR after `220ms` fallback. Used by App to drop the splash from the tree (`visible=false` for one frame, then unmount) so it does not intercept clicks.
   - Reuse the geometry from `HomePage.tsx`'s `NetworkMark` (already an inline SVG with three people). Extract `NetworkMark` to `src/components/NetworkMark.tsx` so both `HomePage` and `SplashScreen` import the same mark; keep the existing hero size (28px) and pass a `size` prop for the splash (64px).

4. **`src/main.tsx`**
   - Before render: `const initialProgramsPromise = fetchActivePrograms();`
   - Pass it to `<App initialProgramsPromise={initialProgramsPromise} />`.
   - Do not `await`; let React render. Firestore will resolve/reject in parallel.
   - Wrap in `.catch(() => undefined)` inside the hook (not here) so React sees the real result. Store both success and error for `HomePage`.

5. **`src/hooks/useBootstrapReady.ts`** (or a small `src/lib/bootstrap.ts`): store the outcome
   - `{ programs: Program[] | null, error: string | null }` from `initialProgramsPromise`, set via `useState` inside `App`.

6. **`src/App.tsx`**
   - Accept `initialProgramsPromise`. Resolve it into `{ programs, error }`. Pass both into `useBootstrapReady` for the `ready` flag.
   - Render `<SplashScreen visible={!ready && !splashExited} onExited={() => setSplashExited(true)} />`.
   - Wrap `<PublicLayout>` in a fragment. `PublicLayout` stays unchanged.
   - Pass `{ programs, error }` to `<HomePage initialPrograms={...} initialError={...} />` via prop or a small context. Keep it as a prop.

7. **`src/pages/HomePage.tsx`**
   - Add optional `initialPrograms` and `initialError` props.
   - When present, seed `activePrograms` / `error` from them and set `loading=false` immediately on mount. Skip one network round trip.
   - On the first render after splash exit (detect with a `useRef<boolean>` + `useEffect` keyed to `!showSplash`), add `animate-[splash-hero-settle_200ms_ease-out_both]` to the hero `<article>` (line 97 in the current file) only. Remove that class on later renders and retries.
   - Touch nothing else in the page. `ProgramsPage` keeps its own fetch; it is a different route and the cold-load splash will not delay it.

8. **Possibly `src/components/PublicLayout.tsx`**: none. Do not touch.

## Design Rationale (R-31 one-liners)

- **Color (paper + burgundy + accent):** sudah ada design system. Splash tidak menambah warna baru supaya ia milik produk, bukan template.
- **Typeface (Fraunces for wordmark, Public Sans for tagline):** konsisten dengan `--font-display` / `--font-sans` di `index.css`.
- **Mark animation (breath on 3 nodes):** memberi isyarat "aplikasi sedang bersedia" tanpa spinner generik. Menghubungkan tiga orang adalah logo produk, bukan ilusi.
- **220ms crossfade (MOTION 2):** affordance peralihan, cukup untuk menunjukkan peralihan, tidak menunggu pengguna.
- **Hero settle (200ms slide-up-in):** memindahkan fokus dari splash ke hero card supaya tidak ada lompatan keras.
- **No trap (A11y):** splash < 2.5s, jadi trap akan menyusahkan pengguna keyboard tanpa manfaat.

## Antislop gate items to watch

- **R-02:** tiada em dash dalam mana-mana copy baru. Copy baru: `AmalLink is getting ready.` (sr-only) dan tagline sedia ada. Tiada em dash.
- **R-03:** splash `flex items-center justify-center px-6` dengan viewport `min-h-dvh`, no horizontal overflow. Test 320px.
- **R-19:** motion purpose written above.
- **R-23:** splash memakai mark/wordmark yang sudah ada (bukan asset baru, tidak mencipta logo baru).
- **R-25:** burgundy-deep `#5e132c` pada paper `#faf6ef` lulus. `text-ink-soft` pada paper juga lulus. Jangan guna `text-ink-mute` pada paper untuk teks kecil.
- **R-26 / R-39:** splash tidak ada button. Ia `role="status"`. Tiada dead control.
- **R-27:** splash bukan UI data; page-level loading/empty/error states sedia ada kekal dan masih berfungsi (splash hanya delay page, tidak gantikan state).
- **R-32:** skip-to-content link tetap reachable melalui splash? Tidak; splash fixed full-screen menutup link. **Fix:** letak splash di belakang skip link dengan `z-40` dan skip-link `z-[60]` sedia ada. Skip link masih boleh `Tab` dari luar viewport. Splash `pointer-events-none` selepas `visible=false`. Semasa `visible=true`, splash menutup; tiada content di bawah untuk di-tab, jadi trap tidak perlu tetapi Tab mesti boleh sampai skip link selepas splash hilang. Verify.
- **R-35:** run `npm run dev`, click through: splash muncul, hilang, hero settle, reload, offline (DevTools Network offline), 320px width, keyboard Tab through skip link, `prefers-reduced-motion` via DevTools.
- **R-40:** splash tidak ada `<img>`. Mark SVG inline, tiada network request tambahan.
- **R-37:** dial sudah ditetapkan mengikut design system sedia ada.
- **R-34:** projek bukan multi-theme. Tiada toggle. Tiada risiko.

## Validation checklist (for implementer)

- [ ] `npm run build` lulus tanpa TypeScript error.
- [ ] `npm run dev`, buka `http://localhost:3000/`. Console bersih.
- [ ] Cold load: splash muncul dengan mark + wordmark + tagline. Hilang dalam masa ≤2.5s.
- [ ] Route Home: hero card render orchestrated "settle" sekali, bukan setiap kali.
- [ ] Reload: splash muncul semula.
- [ ] Navigate Home → Programs → News → Home: splash tidak muncul semula.
- [ ] Offline cold load (DevTools Network: offline, kemudian hard reload): splash hilang ≤2.5s, page menunjukkan error state sedia ada, `Try again` berfungsi selepas online.
- [ ] DevTools: emulate `prefers-reduced-motion: reduce`. Splash muncul/hilang tanpa animasi, hero tanpa settle.
- [ ] 320px width: splash tidak overflow. `AmalLink` + tagline wrap mesra.
- [ ] Keyboard: Tab → skip link muncul, Enter → main content. Setiap interactive element di bawah splash masih boleh difokus selepas splash hilang.
- [ ] Screen reader (VoiceOver/NVDA): `AmalLink is getting ready.` disebut sekali. Tiada double announce.
- [ ] No new network requests ke Firebase/Google Fonts akibat splash.

## Out of scope

- Firestore IndexedDB offline persistence.
- Splash per-route.
- Splash onboarding / welcome.
- Inline HTML splash in `index.html`.
- Touching `PublicLayout`, `ProgramsPage`, `RegisterPage`, `NewsPage`, `AmalChat`, `AppStatus`.
- New assets, logos, fonts.
- New dependencies.

## Delivery Gate report (to be produced at handoff)

Run the antislop Delivery Gate (four blocks) after implementation and paste the PASS/FAIL report with the click-through evidence list. Do not claim PASS without the recorded element list (R-35).
