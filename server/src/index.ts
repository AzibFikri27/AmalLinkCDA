import './loadEnv.js';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { getServerConfig, isMailerConfigured } from './config.js';
import { sendRegistrationConfirmationEmail, verifyMailerConnection } from './mailer.js';
import { validateConfirmationPayload } from './validation.js';

const app = express();
const serverConfig = getServerConfig();

// Track recently sent registration IDs to prevent duplicate emails on accidental double-submits.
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

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || serverConfig.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST'],
  })
);

app.use(express.json({ limit: '16kb' }));

const confirmationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many confirmation email requests. Please try again later.' },
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mailerConfigured: isMailerConfigured(),
  });
});

app.post('/api/registrations/confirmation-email', confirmationLimiter, async (req, res) => {
  const validation = validateConfirmationPayload(req.body);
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
    res.json({ ok: true, sent: true, deduplicated: true });
    return;
  }

  try {
    const result = await sendRegistrationConfirmationEmail(data);
    markSent(data.registrationId);
    res.json({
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
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    const status = message.includes('CORS') ? 403 : 400;
    res.status(status).json({ ok: false, error: message });
  }
);

app.listen(serverConfig.port, () => {
  console.log(`[server] Email server listening on http://localhost:${serverConfig.port}`);
  void verifyMailerConnection();
});
