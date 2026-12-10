# Register Page (ganti popup modal)

Tukar aliran pendaftaran daripada popup `RegistrationModal` kepada page penuh di `/programs/:programId/register`.

## Keputusan (disahkan user)

- URL: `/programs/:programId/register` (deep link, boleh share, browser back berfungsi).
- Layout: dua kolum desktop. Kiri kad ringkasan program, kanan form. Mobile satu kolum.
- Selepas submit: tunjuk success panel dalam page (butang balik ke senarai program). Tiada redirect.
- `RegistrationModal.tsx` dibuang.
- Semua CTA "Register" (page Programs, kad Home, hero Home) terus ke page register baru.

Design direction: kekal guna design system sedia ada (`src/index.css`: paper/ink, burgundy, accent, Fraunces + Public Sans, radius frame/card/control). Dial diwarisi daripada site sedia ada: ENERGY 1 / RHYTHM 2 / MOTION 1.

## Perubahan fail

### 1. Fail baru: `src/pages/RegisterPage.tsx`

Komponen `RegisterPage`, guna `useParams<{ programId: string }>()` dan `useNavigate()`.

State:
- `program`, `loadingProgram`, `programError` (null = program tak dijumpai)
- `questions`, `loadingQuestions`, `questionsError`
- `fullName`, `email`, `phone`, `answers` (sama seperti modal lama)
- `submitting`, `submitError`, `isSuccess`

Pengambilan data (`useEffect` ikut `programId`):
- `fetchProgramById(programId)`:
  - `null` -> papar "Program not found" (page header + link balik ke `/programs`).
  - throw -> papar error state dengan butang "Try again" (reload oleh `programId`).
- Jika program dijumpai, `fetchProgramQuestions(program.id)` (fetch berasingan supaya kegagalan soalan tidak menghalang paparan program). Reset semua input bila `programId` berubah.
- Guna flag `isMounted` dalam cleanup seperti modal lama.

Validasi submit (kekal sama dengan modal lama): full name, email ada `@`, phone, semua soalan `required`. Kemudian `submitRegistration({ projectId: program.id, volunteerName, volunteerEmail: email, phone, answers })` -> `setIsSuccess(true)`.

Layout:
- Satu `h1` sahaja (nama halaman, contoh "Register for {program.title}"), jadi heading dalam kad ringkasan dan form jadual `h2`/`h3` tanpa skip level.
- Mobile: satu kolum, ringkasan program di atas form.
- Desktop (`lg:`): grid `lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start`, form di kanan. Kad ringkasan `lg:sticky lg:top-24` supaya kekal nampak ketika scroll form panjang.
- Kad ringkasan (kiri): imej program (`imageDataUrl`, dengan `width`/`height` + `aspect-[16/9]`, `loading="eager"` + `fetchPriority="high"` sebab ini hero visual page), tajuk, tarikh (guna `formatEventDate`), venue + alamat, notes (`whitespace-pre-line break-words`).
- Form (kanan): kad `border-paper-edge bg-paper` dengan seksyen "Your contact information" dan "Program requirements" (label department style sedia ada). Field, `parseSelectOptions`, dan semua jenis soalan (`select`/`textarea`/`number`/`date`/`checkbox`/text) disalin dari modal lama tanpa ubah logik.
- Butang footer form: "Cancel" (link ke `/programs`, bukan button) + "Submit registration". Minimum tap 44px.
- Success panel ganti form: ikon check accent, mesej "Registration confirmed", butang link "Back to programs" (`/programs`) dan "Register for another program" (kekal `/programs`). Guna `role="status"` dan fokuskan heading success.

Aksesibiliti / keadaan:
- Loading, error, "program not found", questions error, submit error (dengan `role="alert"` atau `aria-live`) semua ada. Tidak ada popup/trap fokus sebab ini page biasa.
- Bila `isSuccess`, `window.scrollTo({ top: 0 })` atau fokus heading success supaya user tahu submit berjaya.
- Tiada em dash dalam copy baru.

### 2. `src/App.tsx`

Tambah `<Route path="/programs/:programId/register" element={<RegisterPage />} />` sebelum catch-all `*`.

### 3. `src/pages/ProgramsPage.tsx`

- Buang import `RegistrationModal`, state `selectedProgram`.
- Kad: ganti `onRegister={() => setSelectedProgram(program)}` dengan `registerTo={\`/programs/${program.id}/register\`}` (prop baru ProgramCard, lihat no. 5).
- Buang `<RegistrationModal ... />`.

### 4. `src/components/ProgramCard.tsx`

- Ganti prop `onRegister?: () => void` dengan `registerTo?: string`.
- CTA: jika `registerTo` ada -> `<Link to={registerTo} className={ctaClass}>Register</Link>`; jika tiada -> kekal `<Link to="/programs">` (default untuk kad Home).

### 5. `src/pages/HomePage.tsx`

- Hero "Browse open programs" kekal ke `/programs`.
- Featured hero card: butang "Register for this program" -> `to={\`/programs/${featured.id}/register\`}`.
- Kad `rest`: `ProgramCard` -> tambah `registerTo={\`/programs/${program.id}/register\`}`.

### 6. Padam `src/components/RegistrationModal.tsx`

Selepas itu jalankan `grep -r "RegistrationModal" src` untuk pastikan tiada rujukan tinggal.

## Kesan sampingan yang perlu disemak

- PWA: `vite.config.ts` guna fallback SPA. Sahkan deep link `/programs/:id/register` selepas refresh masih dilayan (dev `vite` lalai SPA fallback). Jika ada `navigateFallback` yang disenaraikan secara eksplisit, pastikan catch-all `/index.html` kekal.
- `title` dokumen: pada page register, set `document.title = \`Register | ${program.title} | AmalLink\`` dalam `useEffect`, reset pada unmount. (Dinilai sebagai kerja kecil yang sepadan dengan deep link yang boleh di-share.)

## Risiko

- `fetchProgramQuestions` memerlukan Firestore rules benarkan baca soalan; kegagalan ditangani sebagai `questionsError` dan form tetap boleh submit dengan contact info sahaja (sama seperti modal lama).
- Program berstatus bukan Open/Active masih dibenarkan daftar melalui deep link kerana `fetchProgramById` tidak menapis status. Kekal selaras dengan tingkah laku lama; **di luar skop** melainkan user minta hadkan.
- Pautan "Register" pada kad Home kini pergi ke page penuh, bukan `/programs`. Sahkan tiada test/snapshot yang bergantung pada href lama.

## Validasi (R-35)

1. `npm run build` (tsc + vite) lulus tanpa ralat.
2. `npm run dev`, klik-through manual dan rekod satu-per-satu:
   - `/programs` -> klik "Register" pada kad -> URL jadi `/programs/<id>/register`, ringkasan + imej program muncul.
   - Refresh page register -> kandungan masih dimuat (deep link berfungsi).
   - Home hero featured "Register for this program" -> page register program berkenaan.
   - Kad Home `rest` "Register" -> page register program berkenaan.
   - Submit form kosong -> error validasi muncul, field pertama relevan difokus.
   - Isi lengkap + soalan wajib -> submit -> success panel + "Back to programs" kembali ke `/programs`.
   - Tab melalui semua field/butang, Enter/Space berfungsi, fokus kelihatan.
   - URL `/programs/tidak-wujud/register` -> state "Program not found" dengan link balik.
   - Mobile viewport (<= 640px): tiada overflow horizontal, butang min 44px, ringkasan di atas form.
3. Console tanpa ralat selepas setiap langkah.
