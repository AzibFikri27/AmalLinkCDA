# HomePage hero background video

## Goal

Guna `src/media/gemini_generated_video.mp4` sebagai latar belakang penuh **seluruh hero section** HomePage (`src/pages/HomePage.tsx`, `<section aria-labelledby="home-heading">`), di belakang headline + CTA + kad `ProgramFeatured`, tanpa memecahkan kebolehbacaan, aksesibiliti, atau prestasi.

## Design Read (locked)

> Warm editorial community directory, film background as texture only, dial **ENERGY 3 / RHYTHM 3 / MOTION 3**. Video is a passive backdrop, not a second motion language: no UI controls, no scroll-driven playback.

Alasan ringkas:

- Video hanya dekoratif (scroll, bukan storytelling). Ia mesti `aria-hidden`, tiada kawalan, tiada loop baru yang "dijemput" pengguna.
- Kontras teks dibuat secara matematik: scrim burgundy-deep sedia ada `.hero-scrim` dikekalkan dan diperkukuh di atas video, jadi `on-dark` masih AA ke atas mana-mana frame video.

## Decisions (locked with user)

| # | Decision | Value |
|---|---|---|
| D1 | Lokasi | Seluruh `<section>` hero HomePage (headline kiri + `ProgramFeatured variant="hero"` kanan) |
| D2 | Playback | `autoPlay`, `loop`, `muted`, `playsInline`, `preload="metadata"`, tiada `controls`, `aria-hidden="true"`, `pointer-events-none`, `tabIndex={-1}` |
| D3 | Reduced motion | `prefers-reduced-motion: reduce` atau `navigator.connection?.saveData === true` → video **tidak dimuat** dan tidak dimainkan; hero kekal `surface-dark` solid |
| D4 | Optimize fail | Cek saiz/codec fail; jika > 3–4 MB atau codec bukan H.264 baseline/main, compress/turunkan ke 720p H.264 + `faststart` (ffmpeg) |
| D5 | Fallback | Tiada poster image, tiada layout shift. Hero kekal `surface-dark`; video `opacity-0` → `opacity-100` selepas `onPlaying` (`transition-opacity duration-300`). Kalau `onError` / autoplay block / `prefers-reduced-motion`, video tak nampak dan hero kekal seperti sekarang |
| D6 | Scrim & kontras | `.hero-scrim` sedia ada (kiri 0.96 → 0.85 → 0.35 → 0) dikekalkan selepas `<video>`, sebelum kandungan. Alasan: `on-dark` (#faf6ef) ke atas burgundy-deep pada 96% = tetap ≥ 12:1; nilai 0.85 pada 40% masih AA untuk teks yang tiada di sana (headline hanya dalam 0–40% kolum kiri) |
| D7 | PWA | Tiada dari dynamic import akan masuk precache Workbox secara automatik (hash asset). Sahkan `dist` tidak membengkak di precache sehingga melebihi `maximumFileSizeToCacheInBytes`; kalau ya, `runtimeCaching` untuk `mp4` sahaja, bukan precache |
| D8 | Tiada perubahan | `ProgramFeatured`, `SplashScreen`, `useScrollReveal`, header/footer, CTA band bawah — semua tidak disentuh |

## Files to change

| File | Change |
|---|---|
| `src/media/gemini_generated_video.mp4` | Kekal di lokasi ini. Compress in-place jika perlu (D4); simpan sebagai H.264 `.mp4` dengan `-movflags +faststart` |
| `src/pages/HomePage.tsx` | Tambah `<video>` latar + scrim dalam hero `<section>`. Import video via `const heroVideo = new URL('../media/gemini_generated_video.mp4', import.meta.url).href;` (atau `import heroVideo from '../media/gemini_generated_video.mp4?url'`). Logik `reduced-motion` / `saveData` + state `playing` / `failed`, guna `useRef<HTMLVideoElement>` dan `useEffect`. Konten sedia ada dinaikkan jadi `relative` (dah ada `mx-auto grid ...` — tambah `relative` pada wrapper kandungan supaya berada di atas video). |
| `src/index.css` | Tambah helpers kecil dalam `@layer components`: `.hero-video { object-fit: cover; }` (optional — Tailwind `object-cover` dah cukup). **Tidak perlu** ubah `.hero-scrim`. Jika mahu, tambah komen ringkas di atas `.hero-scrim` menyebut ia juga menutup video hero Home. |
| `.kilo/plans/` | Plan ini sahaja. Tiada plan lain diubah |

### Explicit out of scope

- Tiada butang mute/unmute, tiada kawalan playback, tiada UI video.
- Tiada poster image (`.webp`/`.jpg`) dihasilkan atau diimport.
- Tiada `fetchpriority` / lazy media hints baru di `index.html`.
- Tiada perubahan pada `vite.config.ts` (kecuali D7 mengesahkan precache OK; kalau tidak, boleh tambah 5 baris `runtimeCaching` untuk `/.*\.mp4$/`).
- Tiada gerakan baru seperti parallax atau video scaling ikut scroll.

## Implementation notes

### `HomePage.tsx` — struktur hero

Bantuan kecil (within file, tiada file komponen baru untuk elak over-abstraction):

```tsx
const heroVideo = new URL('../media/gemini_generated_video.mp4', import.meta.url).href;
```

State & logika:

```tsx
const videoRef = useRef<HTMLVideoElement>(null);
const [videoPlaying, setVideoPlaying] = useState(false);
const reduceVideo = useRef(false); // true bila reduced-motion / saveData

useEffect(() => {
  if (typeof window === 'undefined') return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  reduceVideo.current = prefersReduced || saveData;
  if (reduceVideo.current) return;

  const video = videoRef.current;
  if (!video) return;
  // Autoplay kadang direject bila StrictMode remount; try() safely ignores.
  const tryPlay = () => { video.play().catch(() => {}); };
  tryPlay();
  // Bila user kembali ke tab, some browsers suspend autoplay.
  const onVisibility = () => { if (!document.hidden && video.paused) tryPlay(); };
  document.addEventListener('visibilitychange', onVisibility);
  return () => document.removeEventListener('visibilitychange', onVisibility);
}, []);
```

Markup hero (dalam `<section ... className="relative overflow-hidden surface-dark">`):

```tsx
{!reduceVideo.current && (
  <video
    ref={videoRef}
    aria-hidden="true"
    tabIndex={-1}
    muted
    loop
    playsInline
    preload="metadata"
    src={heroVideo}
    poster="" /* tiada poster */
    onPlaying={() => setVideoPlaying(true)}
    onError={() => setVideoPlaying(false)}
    className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out motion-reduce:transition-none ${videoPlaying ? 'opacity-100' : 'opacity-0'}`}
  />
)}
<div aria-hidden="true" className="hero-scrim absolute inset-0" />
<div className="relative mx-auto grid w-full max-w-6xl ..."> ... </div>
```

Nota:

- Guna `reduceVideo.current` dlm render sebelum `useEffect` (baca synchronous dari `window.matchMedia` + `navigator.connection` dalam `useState(() => ...)` supaya render pertama buat keputusan tepat, bukan hanya selepas effect):

  ```tsx
  const [reduceVideo] = useState(() => {
    if (typeof window === 'undefined') return true;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return prefersReduced || conn?.saveData === true;
  });
  ```

  Jika `reduceVideo === true`, `<video>` **tidak dirender sama sekali** → browser tidak akan request/dimension `src` video. Ini memenuhi D3.
- `muted` perlu ditetapkan sebelum `play()` (React pasang attribute; Chrome autoplay policy perlukan `muted` pada elemen ketika play). `playsInline` untuk iOS Safari.
- `hero-scrim` sedia ada hanya gradient dari kiri (100deg) — bahagian kanan hero (kad featured) sudah ada `bg-burgundy-deep` sendiri dalam `ProgramFeatured` (variant hero auto bg bila ada `heroImageDataUrl`). Jika featured tiada heroImage, kad poster pakai `bg-paper-deep` yang legible. Tiada perubahan.
- Kad featured hero (`ProgramFeatured variant="hero"`) mempunyai `relative isolate` — kekal di atas video & scrim. Pastikan wrapper grid (`mx-auto grid ...`) juga `relative` supaya `z-auto` position ikut DOM order: video → scrim → grid → semua legible.
- `motion-reduce:transition-none` pada kelas `<video>` supaya fade-in sendiri pun tiada bila reduced-motion aktif (D3 sudah halang render, jadi ini hanya defensive).
- Tiada `autoPlay` attribute literal; kita panggil `video.play()` dalam `useEffect` supaya StrictMode remount (mount → cleanup → mount) tidak autoplay dua kali; StrictMode panggilan kedua idempotent.

### `src/index.css`

Tiada perubahan wajib. Optional komen pada `.hero-scrim`:

```css
/* Readability scrim, not decoration: guarantees AA for paper text over an
   arbitrary program photo or the Home hero backdrop video. The opaque 85%
   side holds the headline. */
```

### Fail video — semakan & optimize (D4)

Sebelum finishing:

1. Semak saiz & codec:

   ```
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,codec_name,bit_rate:format=size,duration -of default=nw=1 "src/media/gemini_generated_video.mp4"
   ```

2. Jika `size > 4 MiB` atau `codec_name` bukan `h264`/`hevc` major, atau `width > 1920`, atau `bit_rate > 1500k`:

   ```
   ffmpeg -y -i "src/media/gemini_generated_video.mp4" -vf "scale=-2:720" -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 26 -preset slow -an -movflags +faststart "src/media/gemini_generated_video.opt.mp4" && Move-Item -Force "src/media/gemini_generated_video.opt.mp4" "src/media/gemini_generated_video.mp4"
   ```

   - `-an` buang audio track (tidak digunakan, muted).
   - `-pix_fmt yuv420p` untuk Safari/Edge.
   - `-movflags +faststart` untuk streaming awal.
   - Target output ≤ 3 MB untuk mobile.

3. Kalau `ffmpeg` tidak ada, catat dalam nota handoff dan abaikan compress — video asal tetap jalan, tetapi sebut warning saiz.

4. Sahkan `npm run generate-pwa-assets` tidak perlu (tiada ikon baru).

### PWA precache (D7)

- Vite akan emit video sebagai hashed asset di `dist/assets/` sebab import via `new URL(..., import.meta.url)`.
- VitePWA `globPatterns` default termasuk `**/*.{js,css,html,ico,png,svg}` — tetapi plugin boleh menambah `mp4`. Sahkan output `dist/sw.js` selepas `npm run build`:
  - Jika video > `maximumFileSizeToCacheInBytes` (default 2 MiB), Workbox akan warn; jika ya, tambah dalam `vite.config.ts`:
    ```ts
    workbox: {
      // ...
      runtimeCaching: [
        // ...existing...
        {
          urlPattern: /\/assets\/.*\.mp4$/,
          handler: 'CacheFirst',
          options: { cacheName: 'hero-video', expiration: { maxEntries: 1, maxAgeSeconds: 30 * 24 * 60 * 60 } },
        },
      ],
    }
    ```
  - Pilihan lebih ringkas: tinggalkan precache untuk video (jika < 4 MiB, mobile data load di first visit tetap berat tetapi scope rollout kita kecil). Sahkan dengan `npm run build` dan lihat `dist/sw.js` saiz.

## Edge cases and risks

| Risk | Mitigation |
|---|---|
| Autoplay diblok (Chrome low Power Mode, iOS Low Power, Safari) | `video.play().catch(() => {})` senyap; `onPlaying` tak fire → `videoPlaying` kekal `false` → hero kekal `surface-dark` solid + scrim. Tiada error UI |
| iOS Safari | `muted` + `playsInline` wajib — kedua-duanya dipasang. `preload="metadata"` tidak auto-load video penuh; hanya metadata |
| StrictMode double mount | `play()` dipanggil dalam `useEffect` cleanup → mount semula panggil lagi, `play()` idempotent. `onError` reset `videoPlaying` |
| Route home → programs → home | `<video>` unmount pada route change, `playing` reset; mount semula autoplay sekali. Video cache browser elak re-download |
| Reduced motion toggled runtime | Nilai dibaca pada mount; toggle runtime selepas mount tak re-eval (acceptable — follows native tabs behavior). Jika user set reduced-motion di OS sebelum muat page, video tak dirender langsung |
| Save-Data on | Sama seperti reduced-motion: `<video>` tak dirender, tiada request video |
| Teks tak cukup kontras pada bahagian tengah video | `.hero-scrim` 85% opacity pada 40% lebar → teks headline dalam 0–40% kekal ≥ 9:1. Jika headline lebih lebar dari 40% pada mobile (tiada scrim kanan), nilai 0.96 di kiri memastikan AA |
| LCP regress | Video bukan LCP (headline teks + kad featured sedia ada LCP). Tiada perubahan `fetchpriority`. Ini neutral |
| CLS | Video `absolute inset-0`, tiada saiz intrinsik dibaca; tiada layout shift. Hero `min-h` dari isi yang ada |
| GPU/battery di mobile low-end | `preload="metadata"` + `muted` + loop satu video 720p ≈ 1–2 Mbps = rendah. Jika perlu loop posteri, boleh semak Lighthouse mobile (bukan blocker) |
| `gemini_generated_video.mp4` dalam `src/media` adalah satu-satunya video | Tidak ada video lain; feature ini scoped hanya ke HomePage |
| `public/` vs `src/media/` | Fail kekal di `src/media/` (user lock). Vite akan hash asset. Jika nanti perlu URL stabil atau replace tanpa deploy, boleh pindah ke `public/media/home-hero.mp4` — di luar scope |

## Validation

1. `npm run build` — tsc + vite tiada TS error; sahkan `dist/assets/gemini_generated_video-*.mp4` wujud dan saiznya ≤ 4 MiB.
2. `npm run dev`:
   - Home route `/`: video autoplay, loop, tiada audio, tiada kontrol, tiada outline tap. Fade-in halus 300ms.
   - Headline + CTA + kad featured kekal legible di atas setiap frame video (scrim kekal).
   - Route ke `/programs` dan kembali `/` → video main semula, tiada remount leak.
3. DevTools Lighthouse mobile: `prefers-reduced-motion: reduce` emulation → `<video>` tidak dirender (elemen tak ada di DOM), hero solid burgundy.
4. DevTools Network throttling Save-Data (Chrome) atau simulate `navigator.connection.saveData = true` (Chrome DevTools override) → `<video>` tak dirender.
5. DevTools emulation iPhone 12 (Safari/Chrome mobile): autoplay with `playsInline` works, no full-screen takeover.
6. Network Slow 4G: hero teks + CTA render segera (video `opacity-0`), video fade-in bila `playing`. Tiada CLS.
7. Keyboard tab through hero: skip-to-content first, headline CTA fokusable, video `tabIndex -1` tak kena tab.
8. Screen reader (NVDA): `<video aria-hidden="true">` tidak dibacakan; headlines, ProgramFeatured kekal normal.
9. Contrast spot check (`.hero-scrim` + dark surface): gunakan `contrast-check.py` atau DevTools color picker pada bahagian kiri hero → `on-dark` (faf6ef) over burgundy-deep = ≥ 12:1 (bukan calon regresi).
10. `npm run build` → inspect `dist/sw.js`: pastikan precache tidak include mp4 > 2 MiB (sila ikut D7).

## Antislop gate items to watch

- **No second motion language.** Video adalah backdrop pasif, bukan loop UI. Tiada butang, tiada scrub, tiada parallax.
- **No souvenir motion.** Loop video tidak "mengajak"; ia tidak ganti splash atau breath-node.
- **No flash of invisible content.** Teks hero render segera (tiada `opacity-0` pada teks). Video sahaja yang fade-in.
- **No control UI.** Tiada mute/pause/fullscreen button — video `aria-hidden`, `tabIndex -1`, `pointer-events-none`.
- **No layout shift.** `absolute inset-0` + `min-h` sedia ada.
- **No hardcoded color.** Guna token `surface-dark` dan `.hero-scrim` yang sudah ada.

## Usage commands

```
npm run build
npm run dev
```

## Open questions

Tiada. Semua keputusan utama telah di-lock dengan user (lokasi seluruh hero, autoplay muted loop, reduced-motion/saveData skip, solid burgundy fallback + fade-in, optimize kalau perlu).
