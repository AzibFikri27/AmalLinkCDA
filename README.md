# AmalLinkCDA

Volunteer registration site for CDA programs.

## Payment proof upload (operators)

Fee programs ask volunteers to upload a payment proof (JPEG, PNG, WebP, or PDF, max 3 MB). The file is uploaded through `POST /api/registrations/payment-proof` and stored in Google Drive via a service account.

1. Create a Google Cloud service account with the Drive API enabled and download its JSON key.
2. Share the target Drive folder with the service-account email as **Editor** (the account also needs storage quota, or uploads fail with `storageQuotaExceeded`).
3. Set these server-only environment variables (Vercel dashboard, or `server/.env` for local dev):
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (paste the PEM on one line with `\n` escapes)
   - `GOOGLE_DRIVE_FOLDER_ID` (the folder ID from its Drive URL)

Never prefix these with `VITE_`; they must stay server-side only.
