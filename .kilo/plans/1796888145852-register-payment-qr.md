# Plan: Display program payment QR on the volunteer registration form

## Goal

On `/programs/:programId/register`, show the program's payment QR (and instructions) whenever the program requires a registration fee, using data from Firestore `projects/{id}`. Today the QR never appears because the program list/detail can't see fee programs.

## Root cause (verified)

`fetchActivePrograms()` in `src/services/programService.ts` is the only lookup path to open programs.

- Attempt 1 queries `where('status', 'in', ['Open', 'Active', 'Completed'])`.
- The admin PWA (`AmalLinkPWA/src/data/programModel.js`, `PROGRAM_STATUSES`) only writes `Draft | Active | Completed | Cancelled` — **never `Open`**.
- Firestore treats a document missing the queried field as not matching `in`, so **`Active` programs are silently excluded**.
- Result: fee programs (normally `Active`) never reach `ProgramsPage`, so there is no Register link and the register page is never opened for them.

When a program *is* reachable, `RegisterPage.tsx` (lines 380–410) already renders the QR correctly under `program.paymentRequired`, reading `paymentQrDataUrl` + `paymentInstructions`. `mapProjectDoc` and `Program` type already map these fields. So the rendering is already correct; the data just doesn't arrive.

## Decisions

- Trigger for the QR block stays `paymentRequired === true` (confirmed by user). No QR shown for free programs even if a stale image exists.
- Firestore field names are fixed as `paymentRequired`, `paymentQrDataUrl` (data URL / image URL), `paymentInstructions` — matches admin PWA writer. No alias/fallback field names.
- Do **not** depend on the virtual `Open` status for public listing.

## Changes

### 1. Fix open-program query — `src/services/programService.ts`

- In `fetchActivePrograms()`, Attempt 1 query for `['Active', 'Completed']` only (drop `'Open'`; keep `'Completed'` so past programs still list). Leave the subsequent all-projects fallback and its `open|active|completed` filter as-is.
- No change to `fetchProgramById`, `mapProjectDoc`, or the typed fields.

### 2. Registration page QR block — `src/pages/RegisterPage.tsx`

Existing block already correct. Apply only light hardening:

- Keep the `{program.paymentRequired && (...)}` wrapper.
- When `paymentRequired` is true but `paymentQrDataUrl` is empty (bad/partial data), render a short fallback line under the heading instead of a blank area, e.g. “Payment details are not available yet. Please contact the organiser before submitting.” — so users aren't stuck with no guidance.
- Keep current alt text, sizing (`w-56`), lazy loading, and the “Registration is confirmed only after payment…” note.

### 3. Optional discoverability (only if requested later)

Program cards do not indicate a fee. Out of scope unless the user asks; note here so it isn't silently added.

## Validation

- Build/type-check passes (`tsc` via the project's existing script).
- With a Firestore project where `status: "Active"` and `paymentRequired: true` + `paymentQrDataUrl` set:
  - It appears under **Open for registration** on `/programs`.
  - “Register” opens the register page and the **Pay before you submit** section shows the QR and instructions.
- Free program (`paymentRequired` absent/false): no QR section, registration still works.
- `paymentRequired: true` with empty QR: fallback message shows, form still submits.
- Completed program: still listed and not registrable (unchanged behavior).
- Run against Firebase rules in `firestore.rules` (projects are publicly readable) — no rule change needed.

## Risks

- Removing `'Open'` from Attempt 1 could hide any legacy doc that used `Open` **if** it also has no `Active`/`Completed`. The all-projects fallback still catches permission-friendly cases; if a real `Open`-only doc exists, keep `'Open'` in the `in` list instead — it is harmless to include. Recommended final query: `['Open', 'Active', 'Completed']`.

## Out of scope

- Admin PWA changes (QR upload/write already implemented there).
- Fee amount display, payment confirmation tracking, or Firestore rule changes.
