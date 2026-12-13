# Plan: Amal AI Chatbot

## Goal
Add a floating AI chatbot named **Amal** to the AmalLink volunteer-registration site. Amal answers user questions about AmalLink in general and can surface live program information from Firestore. It does **not** access personal registration data.

## Decisions reached
1. **Scope:** general Q&A + live program data only (no personal/registration lookups).
2. **AI provider:** OpenAI API (server-side only).
3. **UI:** floating chat bubble on every public page.
4. **Architecture:** backend-centric. The browser calls one endpoint; the server fetches Firestore data, builds the prompt, and calls OpenAI.
5. **Conversation state:** stateless backend. The frontend keeps the last 6–10 messages and sends them as `history` on every request.
6. **Rate limiting:** yes, per-IP window (local dev via `express-rate-limit`; Vercel function via a lightweight in-memory helper).

## Architecture

```
User <---> AmalChat widget (React) <---> POST /api/amal/chat <---> server
                                                         |           |
                                                    OpenAI API   Firestore (live programs)
```

## New files

### Frontend
- `src/types/amal.ts` — `AmalMessage`, `AmalChatRequest`, `AmalChatResponse`.
- `src/services/amalService.ts` — `sendAmalMessage(payload)` calling `/api/amal/chat`.
- `src/components/AmalChat.tsx` — full chat panel UI (messages, input, loading, error).
- `src/components/AmalChatButton.tsx` — floating toggle button.

### Backend
- `server/src/amal.ts` —
  - `fetchProgramSnapshot()` reads active programs from Firestore.
  - `buildSystemPrompt(programs)` returns a concise system prompt with static knowledge + live program snapshot.
  - `generateAmalReply({ message, history, programs })` calls OpenAI.
- `server/src/amalValidation.ts` — validate `AmalChatRequest` shape and bounds.
- `api/amal/chat.ts` — Vercel serverless handler.

### Modified files
- `server/package.json` — add `openai` dependency.
- `server/src/config.ts` — read `OPENAI_API_KEY`; add `isAmalConfigured()`.
- `server/src/index.ts` — add `POST /api/amal/chat` route for local dev.
- `src/components/PublicLayout.tsx` — render `<AmalChat />` globally.
- `.env.example` — add `OPENAI_API_KEY=`.
- `README.md` — brief note about Amal setup.

## Backend endpoint contract

**Request:** `POST /api/amal/chat`
```json
{
  "message": "Program apa yang buka?",
  "history": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Hi, saya Amal." }
  ]
}
```

**Validation:**
- `message` required, string, trimmed, max 1000 chars.
- `history` optional, array, max 10 items.
- Each history item has `role` ∈ {`user`, `assistant`} and `content` string ≤ 2000 chars.

**Response 200:**
```json
{ "reply": "..." }
```

**Response errors:**
- `400` — invalid payload.
- `429` — rate limit exceeded.
- `503` — Amal not configured (missing OpenAI key).
- `502` — OpenAI or Firestore failed after retry.

## Rate limiting
- **Local dev:** reuse `express-rate-limit`; 20 requests per 15 minutes per IP.
- **Vercel:** lightweight in-memory per-IP counter inside the serverless function (best-effort across cold starts). Same limit. Log when limit is hit.

## System prompt content

**Persona:**
"You are Amal, the friendly assistant for AmalLink, a volunteer registration site for CDA community programs. Answer only using the provided knowledge and the live program snapshot. If you don't know, say so. Never reveal internal IDs or sensitive configuration. Never access or speculate about personal registration data. Match the user's language (English or Malay). Keep replies concise."

**Static knowledge to embed:**
- AmalLink lists community programs open for registration.
- Browse `/programs`, pick a program, click Register.
- Registration form requires full name, email, phone, IC number, guardian name, and guardian phone.
- Some programs require payment; users scan the displayed QR code, tick the payment confirmation checkbox, then submit.
- A confirmation email is sent after successful registration when email service is configured.
- Program organisers may share a WhatsApp group link after registration.
- Payment proof upload is currently disabled.
- For account/personal-registration questions, direct users to contact the organiser; Amal cannot access personal data.

**Live snapshot injection:**
- Fetch projects with status `Open` or `Active`.
- For each, include: title, event date, venue, whether payment is required, and short notes.
- If Firestore is unreachable, Amal replies using static knowledge only and mentions that live program data is temporarily unavailable.

## UI behavior

- Floating pill button bottom-right, fixed position, above mobile nav (safe-area + `pb-[calc(4.75rem+env(safe-area-inset-bottom))]` on mobile, `bottom-6` on desktop).
- Click opens a chat panel with header, close button, scrollable message list, and input.
- Welcome message: "Hi, saya Amal. Ada apa-apa saya boleh bantu tentang AmalLink?"
- Show loading dots while waiting for the server.
- Show error bubble with retry button on failure.
- Autofocus input when panel opens.
- Escape key closes panel; focus returns to toggle button.

## Environment variables

Add to `.env.example` (server-only, never `VITE_` prefixed):
```env
# OpenAI for Amal chatbot
OPENAI_API_KEY=
```

Local dev uses `server/.env`. Vercel uses Project Settings > Environment Variables.

## Model and cost
- Use `gpt-4o-mini` by default (configurable via `OPENAI_MODEL` env var).
- Keep snapshot small (< ~2k tokens) to stay within budget.

## Failure modes

| Scenario | Behavior |
|---|---|
| OpenAI key missing | Endpoint returns `503`; UI shows "Amal is not available right now." |
| OpenAI error | Retry once, then return `502`; UI shows friendly error + retry. |
| Firestore unreachable | Amal answers from static knowledge; mention live data unavailable. |
| Rate limit hit | Return `429`; UI asks user to try again later. |
| User asks personal data question | Amal refuses and directs to organiser contact. |
| No programs active | Snapshot empty; Amal says no programs are currently open. |

## Validation plan
1. `npm install` in `server/` after adding `openai`.
2. Run `npm run dev` and `npm run dev:server`.
3. Open chat on Home page and send:
   - "Who are you?"
   - "Program apa yang buka?"
   - "How do I register?"
   - "Can you check my registration status?" (must refuse)
4. Verify Firestore programs appear in replies.
5. Verify rate limiting triggers after 20 rapid requests.
6. Test on mobile viewport: chat button does not overlap bottom nav.
7. Run `tsc -b` and `npm run build:server` with no errors.

## Out of scope
- Persistent chat history across sessions.
- User identification or personal data access.
- Admin dashboard for managing Amal responses.
- Multi-turn tool-calling / function calling (live data is pre-fetched and injected into the prompt).
