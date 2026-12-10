import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isDriveUploadConfigured } from '../../server/src/config.js';
import { uploadPaymentProof } from '../../server/src/driveUploader.js';
import { validatePaymentProofPayload } from '../../server/src/driveValidation.js';

// Allow base64 bodies up to the 3 MB cap (plus ~33% base64 overhead).
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '5mb',
    },
  },
};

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

  const validation = validatePaymentProofPayload(parseBody(req.body));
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
    res.status(200).json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to upload payment proof.';
    console.error(`[drive] Failed to upload payment proof for ${data.programId}:`, message);
    res.status(502).json({
      ok: false,
      error: 'Could not upload payment proof. Please try again in a moment.',
    });
  }
}
