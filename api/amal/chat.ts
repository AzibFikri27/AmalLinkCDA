import type { VercelRequest, VercelResponse } from '@vercel/node';
import { generateAmalReply } from '../../server/src/amal.js';
import { isAmalConfigured } from '../../server/src/config.js';
import { validateAmalChatPayload } from '../../server/src/amalValidation.js';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 20;
const rateLimitStore = new Map<string, RateLimitEntry>();

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS) {
    console.warn(`[amal] Rate limit exceeded for IP ${ip}`);
    return true;
  }
  return false;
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

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    res.status(429).json({ ok: false, error: 'Too many messages. Please try again later.' });
    return;
  }

  const validation = validateAmalChatPayload(parseBody(req.body));
  if (!validation.ok) {
    res.status(400).json({ ok: false, error: validation.error });
    return;
  }

  if (!isAmalConfigured()) {
    res.status(503).json({
      ok: false,
      error: 'Amal is not available right now.',
    });
    return;
  }

  const { data } = validation;

  try {
    const reply = await generateAmalReply({ message: data.message, history: data.history });
    res.status(200).json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate reply.';
    console.error('[amal] Failed to generate reply:', message);
    res.status(502).json({
      ok: false,
      error: 'Amal could not respond right now. Please try again in a moment.',
    });
  }
}
