import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isMailerConfigured } from '../../server/src/config.js';
import { sendRegistrationConfirmationEmail } from '../../server/src/mailer.js';
import { validateConfirmationPayload } from '../../server/src/validation.js';

// Best-effort warm-instance deduplication for accidental double-clicks.
const DEDUPE_TTL_MS = 15 * 60 * 1000;
const sentRegistrationIds = new Map<string, number>();

function isRecentlySent(registrationId: string): boolean {
  const now = Date.now();
  for (const [id, expiresAt] of sentRegistrationIds.entries()) {
    if (expiresAt <= now) {
      sentRegistrationIds.delete(id);
    }
  }
  return sentRegistrationIds.has(registrationId);
}

function markSent(registrationId: string): void {
  sentRegistrationIds.set(registrationId, Date.now() + DEDUPE_TTL_MS);
}

function parseBody(rawBody: unknown): unknown {
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return null;
    }
  }
  return rawBody;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const validation = validateConfirmationPayload(parseBody(req.body));
  if (!validation.ok) {
    res.status(400).json({ ok: false, error: validation.error });
    return;
  }

  if (!isMailerConfigured()) {
    res.status(503).json({
      ok: false,
      error: 'Email service is not configured. Missing GMAIL_USER or GMAIL_APP_PASSWORD.',
    });
    return;
  }

  const { data } = validation;

  if (isRecentlySent(data.registrationId)) {
    res.status(200).json({ ok: true, sent: true, deduplicated: true });
    return;
  }

  try {
    const result = await sendRegistrationConfirmationEmail(data);
    markSent(data.registrationId);
    res.status(200).json({
      ok: true,
      sent: true,
      messageId: result.messageId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send confirmation email.';
    console.error(`[mailer] Failed to send confirmation for ${data.registrationId}:`, message);
    res.status(502).json({
      ok: false,
      error: 'Could not send confirmation email.',
    });
  }
}
