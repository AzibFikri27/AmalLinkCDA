import './loadEnv.js';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { getServerConfig, isAmalConfigured, isDriveUploadConfigured, isMailerConfigured } from './config.js';
import { generateAmalReply } from './amal.js';
import { uploadPaymentProof } from './driveUploader.js';
import { validatePaymentProofPayload } from './driveValidation.js';
import { sendRegistrationConfirmationEmail, verifyMailerConnection } from './mailer.js';
import { validateAmalChatPayload } from './amalValidation.js';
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

const paymentProofLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many payment proof uploads. Please try again later.' },
});

const amalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many messages. Please try again later.' },
});

// Payment proof bodies carry a base64 file; this route needs a larger limit than the rest of the API.
const paymentProofBodyParser = express.json({ limit: '5mb' });

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mailerConfigured: isMailerConfigured(),
    driveUploadConfigured: isDriveUploadConfigured(),
    amalConfigured: isAmalConfigured(),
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

app.post(
  '/api/registrations/payment-proof',
  paymentProofLimiter,
  paymentProofBodyParser,
  async (req, res) => {
    const validation = validatePaymentProofPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ ok: false, error: validation.error });
      return;
    }

    if (!isDriveUploadConfigured()) {
      res.status(503).json({
        ok: false,
        error: 'Payment proof upload is not configured. Please contact the organiser.',
      });
      return;
    }

    const { data } = validation;

    try {
      const result = await uploadPaymentProof({
        programTitle: data.programTitle,
        volunteerName: data.volunteerName,
        mimeType: data.mimeType,
        buffer: data.buffer,
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload payment proof.';
      console.error(`[drive] Failed to upload payment proof for ${data.programId}:`, message);
      res.status(502).json({
        ok: false,
        error: 'Could not upload payment proof. Please try again in a moment.',
      });
    }
  }
);

app.post('/api/amal/chat', amalLimiter, async (req, res) => {
  const validation = validateAmalChatPayload(req.body);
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
    res.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate reply.';
    console.error('[amal] Failed to generate reply:', message);
    res.status(502).json({
      ok: false,
      error: 'Amal could not respond right now. Please try again in a moment.',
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
