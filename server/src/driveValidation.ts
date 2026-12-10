export const MAX_PROOF_BYTES = 3 * 1024 * 1024;

export const ALLOWED_PROOF_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export interface PaymentProofRequest {
  programId: string;
  programTitle: string;
  volunteerName: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  sizeBytes: number;
}

type ValidationResult =
  | { ok: true; data: PaymentProofRequest }
  | { ok: false; error: string };

const BASE64_REGEX = /^[A-Za-z0-9+/]+={0,2}$/;

function sanitizeSingleLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function matchesSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return buffer.subarray(0, 4).toString('ascii') === '%PDF';
    default:
      return false;
  }
}

export function validatePaymentProofPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' };
  }

  const record = body as Record<string, unknown>;
  const programId = sanitizeSingleLine(record.programId, 128);
  const programTitle = sanitizeSingleLine(record.programTitle, 200);
  const volunteerName = sanitizeSingleLine(record.volunteerName, 120);
  const fileName = sanitizeSingleLine(record.fileName, 200);
  const mimeType = sanitizeSingleLine(record.mimeType, 100).toLowerCase();
  const fileBase64 = typeof record.fileBase64 === 'string' ? record.fileBase64.trim() : '';

  if (!programId) return { ok: false, error: 'Missing programId.' };
  if (!programTitle) return { ok: false, error: 'Missing programTitle.' };
  if (!volunteerName) return { ok: false, error: 'Missing volunteerName.' };
  if (!fileName) return { ok: false, error: 'Missing fileName.' };

  if (!(ALLOWED_PROOF_TYPES as readonly string[]).includes(mimeType)) {
    return { ok: false, error: 'Unsupported file type. Upload a JPEG, PNG, WebP, or PDF.' };
  }

  if (!fileBase64 || !BASE64_REGEX.test(fileBase64)) {
    return { ok: false, error: 'Payment proof file is missing or not valid base64.' };
  }

  // Real byte length is bounded by the base64 length; reject before decoding huge strings.
  const approxBytes = Math.floor((fileBase64.length * 3) / 4);
  if (approxBytes > MAX_PROOF_BYTES + 2) {
    return { ok: false, error: 'Payment proof is too large. Maximum size is 3 MB.' };
  }

  const buffer = Buffer.from(fileBase64, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'Payment proof file is empty.' };
  }
  if (buffer.length > MAX_PROOF_BYTES) {
    return { ok: false, error: 'Payment proof is too large. Maximum size is 3 MB.' };
  }
  if (!matchesSignature(buffer, mimeType)) {
    return { ok: false, error: 'File contents do not match the declared file type.' };
  }

  return {
    ok: true,
    data: {
      programId,
      programTitle,
      volunteerName,
      fileName,
      mimeType,
      buffer,
      sizeBytes: buffer.length,
    },
  };
}
