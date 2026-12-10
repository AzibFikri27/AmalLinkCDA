# Plan: Payment proof upload to Google Drive on the registration form

## Goal

On `/programs/:programId/register`, when the program requires a fee (`paymentRequired === true`), let the volunteer upload a payment proof file. The file is stored in a configured Google Drive folder via a server endpoint, and the resulting Drive link is saved on the Firestore `registrations` document for admin review. On fee programs, uploading proof is **required** before the form can be submitted.

## Decisions (confirmed with user)

- **Architecture:** server-side endpoint (Vercel serverless + express dev server), authenticated with a **Google service account JWT**. No Drive credentials in the browser bundle.
- **When the field shows:** only when `paymentRequired === true`. Free programs are unchanged.
- **Required:** on fee programs, submission is blocked until proof is uploaded successfully. On free programs, no proof field and no change.
- **Firestore:** the Drive link/ID is stored in the `registrations` document created by `submitRegistration`.
- **File rules:** JPEG, PNG, WebP, PDF; **max 3 MB** (base64 JSON body ≈ 4 MB, under Vercel's ~4.5 MB limit).
- **Drive layout:** single root folder ID from env; filename `{programTitle}__{volunteerName}__{YYYY-MM-DD-HHmm}.{ext}` (problems stripped to safe chars, truncated).
- **Upload timing:** the browser uploads **on file select**; the returned Drive fileId/link is held in React state and included in the final `submitRegistration` call.
- **Auth:** service-account JWT signed with `node:crypto` (built into Node 20+/Vercel), exchanged for an access token; no `googleapis` dependency.

## Explicitly out of scope

- Changing the payment QR block or the "I have completed the payment" checkbox (leave as-is; proof is additive).
- Admin PWA (`AmalLinkPWA/`) reading the new fields. Firestore `registrations` is only readable by active PICs, so admins can already read these fields; wiring them into the admin UI is a separate change.
- Per-program Drive subfolders, file preview/thumbnail, virus scanning, or deleting Drive files.
- Editing `firestore.rules` (see Risks — no rule change required).

## Data contract

### Wire: `POST /api/registrations/payment-proof` (JSON)

Request body:
```ts
{
  programId: string;
  programTitle: string;
  volunteerName: string;
  fileName: string;      // original name, used only for the extension
  mimeType: string;      // must be one of the allowed types
  fileBase64: string;    // base64 (no data: prefix), decoded size <= 3 MB
}
```

Success `200`:
```ts
{ ok: true, fileId: string, webViewLink: string, name: string }
```

Errors: `400` invalid input / bad size / disallowed type, `503` not configured, `502` Drive failure — all `{ ok: false, error: string }` (same style as `confirmation-email.ts`).

### Firestore `registrations/{id}` (additive fields)

```ts
paymentProof?: {
  fileId: string;
  webViewLink: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string; // ISO
}
```

Also accept an optional `paymentProofStatus: 'uploaded' | 'missing'` only if the user later wants "optional" mode; for this plan fee programs always have proof, free programs omit both fields.

## Changes

### 1. Server config — `server/src/config.ts`

Add to `getServerConfig()` return (do **not** put in `server/src/validation.ts`, which is browser-bundled via `api/confirmation-email.ts`):

```ts
googleServiceAccountEmail: (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim(),
googleServiceAccountPrivateKey: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim(),
googleDriveFolderId: (process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim(),
```

Add:
```ts
export function isDriveUploadConfigured(): boolean {
  const c = getServerConfig();
  return Boolean(c.googleServiceAccountEmail && c.googleServiceAccountPrivateKey && c.googleDriveFolderId);
}
```

### 2. New: Drive uploader — `server/src/driveUploader.ts`

Server-only module (imported only by the API handler, never by the client bundle). Implement:

- **Token cache:** module-scoped `{ token, expiresAt }`; reuse until ~60 s before expiry (same warm-instance pattern as the email dedupe maps).
- `getAccessToken()`: build JWT header/claim `{ iss: email, scope: 'https://www.googleapis.com/auth/drive', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }`; sign with `crypto.createSign('RSA-SHA256')` using the private key; POST form-urlencoded `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<jwt>` to `https://oauth2.googleapis.com/token`; return `access_token`.
- `uploadPaymentProof(input): Promise<{ fileId: string; webViewLink: string; name: string }>`:
  1. `fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,name', { method:'POST', headers:{ Authorization:\`Bearer ${token}\`, 'Content-Type':'multipart/related; boundary=...' }, body: <multipart> })`.
  2. Multipart: part 1 JSON `{ name, parents: [folderId] }`, part 2 the decoded file bytes with its `Content-Type`.
  3. Throw a typed error with a readable message on non-2xx (include Drive's `error.message`).
- Filename helper: strip `\/\\?%*:|"<>` and control chars from title/name, collapse spaces to `_`, truncate each part to ~60 chars, timestamp `YYYY-MM-DD-HHmm` in local server time, extension from `mimeType` (`image/jpeg→jpg`, `image/png→png`, `image/webp→webp`, `application/pdf→pdf`).

### 3. Validation — `server/src/driveValidation.ts` (new, server-only)

`validatePaymentProofPayload(body): { ok:true, data:{ programId, programTitle, volunteerName, fileName, mimeType, buffer: Buffer, sizeBytes } } | { ok:false, error }`

- Reuse the `sanitizeSingleLine` + length-cap style from `validation.ts` (copy the small helper; do **not** import `validation.ts` changes into the client bundle).
- Reject: missing fields, `mimeType` not in the allowlist, `fileBase64` not a valid base64 string, decoded byte length `> 3 * 1024 * 1024`, empty file.
- Optional check: first-byte magic numbers for JPEG/PNG/WebP/PDF to reject spoofed MIME (cheap, recommended).

### 4. New endpoint — `api/registrations/payment-proof.ts`

Mirror the shape of `api/registrations/confirmation-email.ts`:
- `POST` only (else `405`).
- `parseBody` (same JSON/string handling).
- `validatePaymentProofPayload` → `400` on failure.
- `isDriveUploadConfigured()` → `503` with a clear env-var message.
- Call `uploadPaymentProof(...)`, return `{ ok:true, fileId, webViewLink, name }`; catch → `502 { ok:false, error }` and `console.error` the details.
- Add `export const config = { api: { bodyParser: { sizeLimit: '5mb' } } };` (Vercel) so base64 bodies aren't rejected early. Note: the platform hard limit (~4.5 MB on Hobby) still applies — 3 MB cap + 33 % base64 ≈ 4.1 MB stays under.

### 5. Express dev server — `server/src/index.ts`

Add `app.use(express.json({ limit: '5mb' }))` (bump from `16kb`) **scoped impact**: also add a dedicated `paymentProofLimiter` (e.g. `max: 10` per 15 min) and `POST /api/registrations/payment-proof` handler with the same validation + `uploadPaymentProof` + error mapping as the Vercel handler. Keep the existing email route limit untouched. Update CORS `methods` if needed (already includes `POST`).

### 6. Update `tsconfig.api.json`

Add `"server/src/driveUploader.ts"` and `"server/src/driveValidation.ts"` to `include` so the type-check script covers them.

### 7. Client service — `src/services/paymentProofService.ts` (new)

```ts
export const MAX_PROOF_BYTES = 3 * 1024 * 1024;
export const ALLOWED_PROOF_TYPES = ['image/jpeg','image/png','image/webp','application/pdf'];
export function validateProofFile(file: File): string | null; // returns error message or null
export async function uploadPaymentProof(input: {
  programId: string; programTitle: string; volunteerName: string; file: File;
}): Promise<{ ok: boolean; fileId?: string; webViewLink?: string; name?: string; error?: string }>;
```

- Reuse `getApiBaseUrl()` pattern from `emailService.ts`.
- Convert `file` → base64 without a `data:` prefix (`FileReader` / `arrayBuffer` + `btoa` in chunks).
- `AbortController` timeout ~30 s (uploads are slower than email).
- Point at `${base}/api/registrations/payment-proof`.

### 8. Types — `src/types/program.ts`

Add:
```ts
export interface PaymentProofInfo {
  fileId: string; webViewLink: string; name: string; mimeType: string; sizeBytes: number; uploadedAt: string;
}
```
Extend `RegistrationInput` with `paymentProof?: PaymentProofInfo;`.

### 9. `src/services/programService.ts` — `submitRegistration`

- Add `if (input.paymentProof) registrationDoc.paymentProof = input.paymentProof;` (or spread) into the `addDoc` payload. No rule change needed (rules only constrain specific fields; extra fields are allowed).
- No change to `mapProjectDoc`/`fetchActivePrograms`.

### 10. UI — `src/pages/RegisterPage.tsx`

Inside the existing `{program.paymentRequired && (...)}` payment `<section>`, after the "I have completed the payment" box, add an **upload** sub-block:

State to add:
```ts
const [proofFile, setProofFile] = useState<File | null>(null);
const [proofStatus, setProofStatus] = useState<'idle'|'uploading'|'uploaded'|'error'>('idle');
const [proofInfo, setProofInfo] = useState<PaymentProofInfo | null>(null);
const [proofError, setProofError] = useState<string | null>(null);
```

Behaviour:
- `<input type="file" id="payment-proof" accept="image/jpeg,image/png,image/webp,application/pdf">`.
- On change: `validateProofFile(file)` → set `proofError` if bad (size/type), do not upload.
- If valid: `setProofStatus('uploading')`, call `uploadPaymentProof({ programId: program.id, programTitle: program.title, volunteerName: fullName, file })`. Requires `fullName` — if empty, prompt the user to fill their name first (or pass `email || 'volunteer'` as fallback; prefer blocking with a message).
- On success: `setProofInfo({ ...result, mimeType: file.type, sizeBytes: file.size, uploadedAt: new Date().toISOString() })`, `setProofStatus('uploaded')`, show file name + a "view" link (`webViewLink`, `target=_blank rel=noopener`) and a "Replace" button that resets to idle.
- On failure: `setProofStatus('error')`, show `proofError`, keep the selected file so the user can retry (Retry button re-calls upload).
- Re-upload on file change replaces `proofInfo`.
- Reset all proof state in the `useEffect` on `programId`/`retryCount` (same place other fields reset).
- Accessibility: label + hint `aria-describedby`, `role="status"` for uploading/uploaded, `role="alert"` for errors, `aria-live="polite"`. Uploading shows a disabled state on Submit already (`submitting`), but also disable Submit while `proofStatus==='uploading'` with a helper text.

Submit gate (in `handleSubmit`, alongside the payment checkbox check):
```ts
if (program.paymentRequired === true) {
  if (proofStatus !== 'uploaded' || !proofInfo) {
    setSubmitError('Please upload your payment proof before submitting.');
    document.getElementById('payment-proof')?.focus();
    return;
  }
}
```
Include `paymentProof: proofInfo` in the `submitRegistration({...})` payload.

Success screen: optionally add a line "Payment proof: `<name>`" with the Drive link (nice-to-have; keep minimal).

### 11. Env examples / docs

- `server/.env.example`: add
  ```
  GOOGLE_SERVICE_ACCOUNT_EMAIL=
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=
  GOOGLE_DRIVE_FOLDER_ID=
  ```
  Add a comment: share the target Drive folder with the service-account email as **Editor**; paste the private key with `\n` escapes.
- `.env.example` (root): same three vars noted under the Vercel section (they are server-only, **not** `VITE_` prefixed).
- Add a short note in `README.md` (needed for operators to set up the service account + folder share). Root README is currently one line; keep the note brief.

## Flow (fee program)

1. Volunteer fills name/email/etc. and the payment checkbox.
2. Picks a file → client validates type/size → `POST /api/registrations/payment-proof` → server validates again, gets/caches a Drive token, uploads to `GOOGLE_DRIVE_FOLDER_ID` with a descriptive name, returns `{ fileId, webViewLink, name }`.
3. Client shows "Uploaded ✓" + view link; keeps `proofInfo` in state.
4. Submit → `submitRegistration` writes the registration doc **including** `paymentProof` → confirmation email flow unchanged.

## Failure modes to handle

- **Drive not configured** → `503`; form shows "Payment proof upload is not available right now. Please contact the organiser." Submit stays blocked (required) — note this means an outage fully blocks fee registrations; acceptable per user's "required" choice, but surface the organiser contact fallback.
- **Upload succeeds, submit fails** → user retries submit; `proofInfo` is still in state so no re-upload. This can leave an orphaned Drive file if they abandon — acceptable, documented.
- **Submitted twice / page refresh** → proof state resets on refresh (file lives only in memory); the user re-uploads. Duplicate Drive files are tolerated.
- **Oversize / wrong type** → caught client-side first (instant), server-side as a safety net.
- **Token expiry mid-session** → token cache refreshes automatically before expiry.
- **Firestore rule** → `paymentProof` is an extra field not constrained by `registrations` rules, so writes still pass. Verify with a test account.

## Validation / test plan

- `npm run build` (root `tsc -b && vite build`) passes; `npx tsc -p tsconfig.api.json` / `npm run build:server` passes.
- **Unit-ish manual checks** with a mock/real service account:
  - Valid PNG ≤ 3 MB uploads and returns a working `webViewLink` opened in Drive.
  - PDF upload works.
  - 3.1 MB file rejected client-side with clear message; server also returns 400 when called directly.
  - `.exe`/SVG/disallowed type rejected.
  - On a fee program, submitting without proof is blocked with the payment-proof error and focus moves to the file input.
  - After upload, submit succeeds and the Firestore doc contains `paymentProof.fileId` and `webViewLink`.
  - Free program: no upload field; submit works as before.
  - Drive env missing: endpoint returns 503 and the form shows the organiser-contact fallback.
  - Disconnect network during upload → error shown, Retry works.
- **Accessibility:** file input keyboard-reachable, status/alert live regions announce upload state, Submit disabled during upload.
- Confirm no service-account strings appear in `dist/` (grep the built JS for `GOOGLE_SERVICE_ACCOUNT` / `private_key`).

## Risks

- **Required-upload + Drive outage blocks all fee registrations.** User accepted "required"; keep the organiser-contact fallback visible on the error state.
- **Vercel body-size ceiling.** 3 MB cap + base64 must stay under the plan limit; if the deployment is on a plan with a 4.5 MB body cap, 3 MB is safe; raising the cap later requires a different upload strategy (e.g. signed resumable upload).
- **Private key formatting** in env vars is error-prone (`\n` escapes); the config replaces `\\n` → newline. Document it.
- **No virus scanning**; only magic-byte MIME check. Acceptable for internal receipts.
- **Orphaned Drive files** when upload succeeds but submit is abandoned; low impact.

## Open items (non-blocking defaults chosen)

- Success-screen display of the proof link: minimal (name only) unless the user wants a full link.
- If the user later wants free programs or donations to accept proofs, switch to the previously discussed `paymentProofStatus` / optional-flag approach — not in this plan.
