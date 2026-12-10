import { createSign, randomUUID } from 'node:crypto';
import { getServerConfig } from './config.js';

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,name';
const TOKEN_EXPIRY_SKEW_MS = 60 * 1000;

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

let cachedToken: { token: string; expiresAt: number } | null = null;

export class DriveUploadError extends Error {}

interface UploadInput {
  programTitle: string;
  volunteerName: string;
  mimeType: string;
  buffer: Buffer;
}

interface UploadResult {
  fileId: string;
  webViewLink: string;
  name: string;
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt - TOKEN_EXPIRY_SKEW_MS > now) {
    return cachedToken.token;
  }

  const config = getServerConfig();
  const issuedAt = Math.floor(now / 1000);
  const exp = issuedAt + 3600;

  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(
    JSON.stringify({
      iss: config.googleServiceAccountEmail,
      scope: DRIVE_SCOPE,
      aud: TOKEN_ENDPOINT,
      iat: issuedAt,
      exp,
    })
  );
  const signingInput = `${header}.${claims}`;

  const signer = createSign('RSA-SHA256');
  signer.update(signingInput);
  const signature = signer.sign(config.googleServiceAccountPrivateKey, 'base64url');
  const assertion = `${signingInput}.${signature}`;

  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  const payload = (await response.json().catch(() => null)) as
    | { access_token?: string; expires_in?: number; error?: string; error_description?: string }
    | null;

  if (!response.ok || !payload?.access_token) {
    const detail = payload?.error_description || payload?.error || `HTTP ${response.status}`;
    throw new DriveUploadError(`Could not authenticate with Google Drive: ${detail}`);
  }

  const expiresInSeconds = Number(payload.expires_in) || 3600;
  cachedToken = {
    token: payload.access_token,
    expiresAt: now + expiresInSeconds * 1000,
  };
  return cachedToken.token;
}

export function buildDriveFileName(programTitle: string, volunteerName: string, mimeType: string): string {
  const safePart = (value: string) =>
    value
      // eslint-disable-next-line no-control-regex
      .replace(/[\\/:*?"<>|%\u0000-\u001f]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 60) || 'untitled';

  const stamp = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const timestamp = `${stamp.getFullYear()}-${pad(stamp.getMonth() + 1)}-${pad(stamp.getDate())}-${pad(
    stamp.getHours()
  )}${pad(stamp.getMinutes())}`;
  const extension = EXTENSION_BY_MIME[mimeType] || 'bin';

  return `${safePart(programTitle)}__${safePart(volunteerName)}__${timestamp}.${extension}`;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  mimeType: string,
  buffer: Buffer
): { body: Uint8Array; boundary: string } {
  const boundary = `amallink-${randomUUID()}`;
  const head = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
      metadata
    )}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');

  const body = Buffer.concat([head, buffer, tail]);

  return { body: new Uint8Array(body.buffer, body.byteOffset, body.byteLength), boundary };
}

export async function uploadPaymentProof(input: UploadInput): Promise<UploadResult> {
  const config = getServerConfig();
  const token = await getAccessToken();
  const name = buildDriveFileName(input.programTitle, input.volunteerName, input.mimeType);

  const { body, boundary } = buildMultipartBody(
    { name, parents: [config.googleDriveFolderId] },
    input.mimeType,
    input.buffer
  );

  const response = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: body as unknown as BodyInit,
  });

  const payload = (await response.json().catch(() => null)) as
    | { id?: string; webViewLink?: string; name?: string; error?: { message?: string } }
    | null;

  if (!response.ok || !payload?.id) {
    const detail = payload?.error?.message || `HTTP ${response.status}`;
    throw new DriveUploadError(`Google Drive rejected the upload: ${detail}`);
  }

  return {
    fileId: payload.id,
    webViewLink: payload.webViewLink || `https://drive.google.com/file/d/${payload.id}/view`,
    name: payload.name || name,
  };
}
