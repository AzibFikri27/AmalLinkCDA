import type admin from 'firebase-admin';

function parseCorsOrigins(raw: string | undefined): string[] {
  const value = (raw || 'http://localhost:3000').trim();
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function getServerConfig() {
  const parsedPort = Number.parseInt(process.env.PORT || '3001', 10);

  return {
    port: Number.isNaN(parsedPort) ? 3001 : parsedPort,
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
    gmailUser: (process.env.GMAIL_USER || '').trim(),
    gmailAppPassword: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, ''),
    mailFromName: (process.env.MAIL_FROM_NAME || 'AmalLink').trim() || 'AmalLink',
    mailReplyTo: (process.env.MAIL_REPLY_TO || '').trim(),
    googleServiceAccountEmail: (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim(),
    googleServiceAccountPrivateKey: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim(),
    googleDriveFolderId: (process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim(),
    openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
    openaiBaseUrl: (process.env.OPENAI_BASE_URL || '').trim(),
    openaiModel: (process.env.OPENAI_MODEL || 'asai/freemodel-4-ds-v4.1flash').trim(),
    firebaseProjectId: (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
    firebaseServiceAccount: parseFirebaseServiceAccount(),
  };
}

function parseFirebaseServiceAccount(): admin.ServiceAccount | undefined {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw.trim()) as Record<string, unknown>;
    if (
      typeof parsed.projectId === 'string' &&
      typeof parsed.clientEmail === 'string' &&
      typeof parsed.privateKey === 'string'
    ) {
      return {
        projectId: parsed.projectId,
        clientEmail: parsed.clientEmail,
        privateKey: parsed.privateKey,
      };
    }
  } catch {
    // Ignore malformed JSON
  }
  return undefined;
}

export function isMailerConfigured(): boolean {
  const config = getServerConfig();
  return Boolean(config.gmailUser && config.gmailAppPassword);
}

export function isDriveUploadConfigured(): boolean {
  const config = getServerConfig();
  return Boolean(
    config.googleServiceAccountEmail &&
      config.googleServiceAccountPrivateKey &&
      config.googleDriveFolderId
  );
}

export function isAmalConfigured(): boolean {
  return Boolean(getServerConfig().openaiApiKey);
}
