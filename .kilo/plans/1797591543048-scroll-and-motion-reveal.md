# Scroll reveal + motion pass (AmalLink public UI)

## Goal

Tambah satu sistem scroll reveal yang sama across semua public page, dan buka semula rule motion repo daripada "MOTION 2, no scroll reveal" kepada **MOTION 3**. Motion kekal sebahagian daripada bahasa produk (paper/burgundy, Fraunces + Public Sans, tiga-node motif), bukan dekorasi template.

## Design Read (locked)

> Community program directory for volunteers and participants, warm editorial language with the 3-node motif, dial **ENERGY 2 / RHYTHM 3 / MOTION 3**.

Aktivasi antislop: **during**.

Reasons (R-31):
- **MOTION 3, bukan 4:** scroll reveal affirm content yang pengguna memang nak baca (sections, rows, cards). Tiada parallax, tiada cinematic, tiada motion yang bergerak sebelum pengguna scroll. ENERGY kekal 2 (calm, public-service) dan RHYTHM kekal 3 (section shapes sedia ada tidak berubah).
- **One reveal language:** semua reveal guna satu helper + satu set CSS classes. Tanpa itu, setiap page akan dapat timing berbeza dan itu jadi slop, bukan system.

## Decisions (locked with user)

| # | Decision | Value |
|---|---|---|
| D1 | Rule upgrade | MOTION 2 → **MOTION 3**. Update comment dalam `src/index.css` (blok `prefers-reduced-motion`) dan tambah blok comment scroll-reveal di atas classes baru. |
| D2 | Reveal type | **Fade + 12px rise, sekali sahaja** setiap section/element. Tiada scale, tiada blur, tiada parallax. |
| D3 | What reveals | Section bodies dan list items. **Hero tidak reveal** (hero ada settle WAAPI sendiri dari splash). |
| D4 | Scroll list behaviour | Element yang lebih rendah dari viewport pada initial load **reveal tanpa animate** (snap visible). Hanya element yang akan masuk viewport through scroll yang animate. |
| D5 | Stagger | Hanya **ProgramRow** dan **ProgramCard** dalam grid/list, 60ms per child, capped 180ms total. Tidak stagger headings. |
| D6 | Reduced motion | `prefers-reduced-motion: reduce` → semua element visible dengan segera, tiada transform, tiada transition. Guna existing global `reduce` block + kelas baru. |
| D7 | Route change | `useScrollReveal` reset bila route berubah (pathname). Helper dengar `useLocation()` supaya navigate tidak trigger reveal untuk element yang sudah di-screen. |
| D8 | Breakage prevention | Guna `IntersectionObserver` satu per satu element, bukan content-visibility. Element selalu dalam DOM, jadi screen reader dan find-in-page berfungsi. |
| D9 | Performance | Observer passes: setiap element observe sekali, unobserve selepas visible. `rootMargin: '0px 0px -8% 0px'` supaya reveal mula sedikit sebelum element penuh masuk viewport. |
| D10 | Fallback | Kalau `IntersectionObserver` tiada (browser lama), semua element visible dengan segera (add class `is-revealed` tanpa animate). |

## Files to change

| File | Change |
|---|---|
| `src/index.css` | Tambah `@keyframes reveal-rise`. Tambah classes `.reveal`, `.reveal.is-revealed`, `.reveal-child` dengan `transition-delay` via CSS variable. Update blok comment MOTION 2 → MOTION 3 dan extend `prefers-reduced-motion` block untuk buang reveal transform. |
| `src/components/useScrollReveal.ts` (baru) | React hook: `useScrollReveal<T extends HTMLElement>(options?: { threshold?: number; rootMargin?: string })` returns `{ ref, className }`. Class: `reveal` + `is-revealed` bila masuk viewport. Resolve initial-state skip (D4). Reduced-motion snap (D6). Fallback (D10). Reset bila pathname berubah (D7). |
| `src/components/Reveal.tsx` (baru) | Component wrapper kecil: `<Reveal as="section" stagger={true}>` yang apply hook + optional stagger. Kalau kita pilih `useScrollReveal` di component parent, `Reveal` tidak perlu dibuat; **pilih komponen sahaja for the first pass** supaya page code kekal ringkas. Lihat `Implementation notes` di bawah. |
| `src/pages/HomePage.tsx` | Wrap `<ProgramRow>` list items dan `<EditorialLink>` pair dalam `<Reveal>`/stagger child. Wrap "Keep exploring" section dan "Join" CTA band. **Hero tidak sentuh.** |
| `src/pages/ProgramsPage.tsx` | Masthead tidak reveal (atas scroll, initial). Reveal "Open for registration" body, featured card body, grid card stagger (via `stagger` prop). Reveal "Completed programs" body + row stagger. |
| `src/pages/NewsPage.tsx` | Reveal empty-state card. Header tidak reveal. |
| `src/pages/RegisterPage.tsx` | Reveal sidebar card dan form card only, on success view. Header tidak reveal. Inputs sendiri tidak reveal individu. Success panel guna `is-revealed` snap sahaja. |
| `src/components/ProgramRow.tsx` | Jangan ubah logic. Kalau page nampung stagger, row hanya terima `className` dari parent. Tiada change dalam file ini (verifikasi saja). |
| `src/components/ProgramCard.tsx` | Sama seperti `ProgramRow`: tiada change logic. Stagger ditangani oleh parent. |
| `src/components/PublicLayout.tsx` | Tiada change. Header, footer dan bottom nav tetap static. |
| `src/components/SplashScreen.tsx` | Tiada change. Splash motion kekal. |
| `src/components/AmalChat.tsx` | Tiada change untuk pass ini (dialog transition sedia ada sudah cukup). |

### Not changed (explicit out of scope)

- Tiada parallax, tiada sticky scroll-driven animation, tiada typewriter, tiada SVG line draw.
- Tiada perpustakaan motion baru (Framer Motion / GSAP). Vanilla `IntersectionObserver` + CSS sahaja.
- Tiada update `vite.config.ts`, CSP, service worker, atau PWA asset.
- Tiada flow behaviour baru (routing, data, submit).
- Hero Home tidak reveal (settle WAAPI sedia ada kekal).
- Splash tidak reveal.
- Dialog (image preview, QR preview, chat panel) tidak reveal; transition sedia ada kekal.

## Implementation notes

### `src/index.css`

1. Update comment blok `prefers-reduced-motion` di line 120: ganti "MOTION 2" dengan satu blok distrukturi:
   ```
   /* MOTION 3: motion guides attention and confirms content as the user reads it.
      Hover, press, load, splash, and section scroll reveal are allowed.
      No parallax, no decorative loops, no motion that runs before the user acts.
      Hero settle and SplashScreen own their own motion; scroll reveal is separate. */
   ```
2. Tambah di `@layer components` (selepas `.reveal-img` dan `.zoom-frame`, kumpulan reveal):
   ```
   .reveal {
     opacity: 0;
     transform: translate3d(0, 12px, 0);
     transition: opacity 420ms cubic-bezier(0.22, 1, 0.36, 1),
                 transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
     will-change: opacity, transform;
   }
   .reveal.is-revealed {
     opacity: 1;
     transform: none;
     will-change: auto;
   }
   .reveal-child.is-revealed {
     transition-delay: var(--reveal-delay, 0ms);
   }
   ```
3. Tambah dalam blok `@media (prefers-reduced-motion: reduce)`:
   ```
   .reveal,
   .reveal-child {
     opacity: 1 !important;
     transform: none !important;
     transition: none !important;
     will-change: auto !important;
   }
   ```
   Reason: existing `animation-duration: 0.01ms` rule tidak sentuh transitions pada `transform` (sama seperti masalah `.zoom-frame` yang sudah ada dalam fail).

### `src/components/useScrollReveal.ts`

Signature:
```
export function useScrollReveal(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: RefObject<HTMLDivElement | null>; className: string }
```

Behavior:
1. `useRef<HTMLDivElement>` (atau generic HTML element).
2. `useEffect` dengan dependencies `[pathname]` (`useLocation()` dari `react-router-dom`).
3. Bila effect jalan:
   - `const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches`.
   - `const hasIO = 'IntersectionObserver' in window`.
   - Kalau `prefersReduced || !hasIO` → `el.dataset.revealed = 'true'` dan return cleanup.
   - Kalau element **atas viewport** (own `getBoundingClientRect().top < window.innerHeight * 0.9`) pada mount → set `el.dataset.revealed = 'true'` **tanpa** animate. Ini handle D4: hero region, dan section yang sudah di-screen.
   - Kalau tidak, buat `IntersectionObserver` dengan `threshold: options?.threshold ?? 0.15`, `rootMargin: options?.rootMargin ?? '0px 0px -8% 0px'`.
4. Set `className` output: `reveal` (default). Bila `revealed` state true, output `reveal is-revealed`. State disimpan dalam `useState`, dan observer `unobserve` selepas fire supaya reveal hanya sekali.
5. Cleanup: `observer.disconnect()`.
6. Reset bila `pathname` berubah: state set ke false, effect re-run; element yang sudah di-screen akan dapat `is-revealed` snap (D4/D7).

Return `{ ref, className }`. Caller yang decide whether apply ke element atau container.

### `src/components/Reveal.tsx`

Wrapper kecil untuk elak boilerplate di tiga page:
```
interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'ul' | 'article' | 'aside';
  stagger?: boolean;
  staggerStep?: number; // default 60
  maxStagger?: number;  // default 180
  children: React.ReactNode;
}
```
Behavior:
- Call `useScrollReveal()`.
- Render `<Tag ref={ref} className={`${revealClass} ${className ?? ''}`} {...rest}>`.
- Kalau `stagger`, iterate children, wrap setiap child dalam span/li dengan `className="reveal-child"` dan `style={{ '--reveal-delay': \`${Math.min(i * step, max)}ms\` }}`. Child sendiri tidak perlu `reveal`, parent yang drive. Simpler: setiap child sendiri guna class `reveal-child` (bukan `.reveal`) dengan transition yang sama supaya `--reveal-delay` apply. Supaya child boleh animate, parent observer set `is-revealed` pada parent; CSS selector `.reveal.is-revealed .reveal-child` apply.
- **Simplify:** sahaja tambah CSS:
  ```
  .reveal.is-revealed .reveal-child {
    opacity: 1;
    transform: none;
    transition-delay: var(--reveal-delay, 0ms);
  }
  ```
  dan `.reveal-child` baseline sama macam `.reveal` (opacity 0, translateY 12px).

`Reveal` dirender sekali per section. Jangan wrapper satu per satu item; guna `stagger`.

## Per-page application

### HomePage
- `<ProgramRow>` list: bungkus `<ul>` dengan `<Reveal as="ul" stagger>` (class existing `mt-5 flex ...` masih di `<ul>`).
- `<EditorialLink>` pair: bungkus grid `<div className="mt-6 grid ...">` dengan `<Reveal as="div" stagger staggerStep={80}>`.
- Closing CTA `<section aria-labelledby="join-cta-heading">`: bungkus dengan `<Reveal as="section">` (section jadi child of Reveal agar reveal affect seluruh band).
- **Tidak reveal:** hero `<section>`, header `<header>`, list header row ("Also open for registration" heading).

### ProgramsPage
- Reveal "Open for registration" `<section>` body (heading + featured + grid). Featured card tunggu anak tunggal, tiada stagger. Grid `<div className="mt-5 grid ...">` guna `<Reveal stagger>`.
- Reveal "Completed programs" `<section>` body, dan `<ul>` guna `<Reveal stagger>`.
- **Tidak reveal:** masthead `<header>`, empty-state, error state.

### NewsPage
- Reveal empty-state `<section>`. Header tunggu.
- Tidak reveal `<header>`.

### RegisterPage
- Reveal grid container untuk `<aside>` dan `<section aria-label="Registration form">` sekaligus (satu Reveal di `<div className="grid...">`). Ini halang CLAUDE form input snap satu-satu.
- Success panel: tidak reveal (kerana `window.scrollTo({top:0})` dan focus heading dibuat dalam code). Guna `is-revealed` snap dari parent sahaja.
- **Tidak reveal:** `<header>`, loading/error/completed views.

## Edge cases and risks

| Risk | Mitigation |
|---|---|
| Reveal bentuk CLS | Element yang belum revealed ada `translateY(12px)` tetapi **opacity 0**, jadi tiada layout shift yang nyata. Elemen tidak collapse; height sebenar dikekalkan. **Jangan** apply reveal pada container yang mengandungi sticky child (RegisterPage `<aside>` adalah sticky; bungkus `<div className="grid...">` sahaja, bukan aside) kerana `transform` pada ancestor akan mati sticky. |
| Sticky `lg:sticky lg:top-24` pada RegisterPage aside | Reveal wrapper mesti `display: contents` atau tiada transform. **Penyelesaian:** untuk RegisterPage, **jangan reveal aside**. Reveal `<section aria-label="Registration form">` sahaja. |
| Reduced motion + reveal | Blok CSS `reduce` di index.css dahulu tindih `transition-duration` sahaja. Tambah `transform: none` dan `opacity: 1` dalam blok baru supaya reveal snap. |
| Route change | `useScrollReveal` reset state via `useEffect` dengan `pathname` dependency. Element dipasang lebih awal daripada observer fire, jadi fallback snap untuk element di-screen. |
| StrictMode double-mount | Observer `disconnect` pada cleanup, re-create. Set state idempotent. Uji dengan `npm run dev` (StrictMode aktif). |
| Splash + Home hero | Hero tidak reveal, jadi tiada konflik dengan settle WAAPI sedia ada. |
| `StrictMode` + observer dalam `useEffect` | Hook mesti guna `useRef` untuk observer supaya re-render tidak re-create. |
| ProgramRow stretched link BUTTON target | Reveal wrapper pada `<ul>` mengubah stacking context kerana `transform: none` bila revealed. Semasa reveal berjalan, stretched link masih boleh diklik; tapi check dengan keyboard tab order. Set `contain: layout` optional kalau stacking bermasalah; **jangan** guna kalau ia memotong stretched `::before` yang extend. |
| LCP | Hero tidak reveal, jadi LCP image Home tidak delay. Pastikan `.reveal` tidak dipasang pada ProgramFeatured hero variant. |
| Text find + screen reader | Elemen kekal dalam DOM dan visible untuk SR selepas reveal; opacity 0 tidak sembunyikan dari SR. Uji dengan NVDA/VoiceOver sekali. |
| Reduced motion + stagger | Blok CSS `reduce` set `transition: none` pada `.reveal-child` juga. |

## Validation

1. `npm run build` (tsc + vite). Tiada TS error dari `useScrollReveal` hook typing.
2. `npm run dev` di desktop **dan** mobile viewport (Chrome DevTools iPhone 12):
   - Home: hero tidak reveal; "Also open" rows reveal sekali; "Keep exploring" cards stagger 80ms; closing CTA band reveal.
   - Programs: masthead snap, open section reveal, grid cards stagger 60ms (capped 180ms), completed rows stagger, refresh tidak re-reveal element yang sudah di-screen.
   - News: state card reveal.
   - Register: sidebar tidak reveal (sticky kekal), form card reveal.
3. `prefers-reduced-motion: reduce` (DevTools emulation): semua page render fully visible, tiada translate, tiada transition. Hero settle, splash, card hover, zoom-frame snap.
4. Keyboard tab through reveal pages: skip-to-content link first, tab order tidak berubah. `aria` tidak hilang.
5. Screen reader smoke test (NVDA desktop): headings dan rows dibacakan, tiada elemen "hidden".
6. Lighthouse mobile (dev build): LCP tidak regress; CLS kekal bawah 0.1.
7. Network throttle Slow 4G: splash → hero settle → scroll reveal tidak drop frame. Unobserve selepas fire (check tab `console.count` sementara sebelum commit).

## Antislop gate items to watch

- **No uniform section template:** reveal sentiasa fade+rise, tiada per-section "special" motion. RHYTHM 3 di layout kekal, MOTION 3 di timing.
- **No GIF-y reveals:** tiada reveal yang berulang bila scroll naik-turun (observer unobserve selepas fire).
- **No flash of invisible content:** element yang jauh di bawah tidak pernah "kosong" — ia sedang di luar viewport. Element di viewport awal snap visible.
- **No souvenir motion:** splash-node dan breath-node kekal satu-satunya loops. Tambah loop baru = slop.
- **No hover reveal:** hover kit sedia ada (zoom-frame, is-lift, btn-* active) kekal. Reveal scroll dan hover motion tidak overlap.

## Usage commands

```
npm run build
npm run dev
```

## Open questions

Tiada. Semua keputusan utama locked dengan user (scroll reveal incorporated, MOTION 3). Baki detail (duration 420ms, 12px rise, stagger 60ms) dipilih untuk selaras dengan `--shadow-elevated` tone dan boleh di-tune dalam implementation tanpa perlu plan update.
