import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isMailerConfigured } from '../server/src/config.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  res.status(200).json({
    ok: true,
    mailerConfigured: isMailerConfigured(),
  });
}
