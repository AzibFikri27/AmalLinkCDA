import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../.env') });

function parseCorsOrigins(raw: string | undefined): string[] {
  const value = (raw || 'http://localhost:3000').trim();
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const parsedPort = Number.parseInt(process.env.PORT || '3001', 10);

export const serverConfig = {
  port: Number.isNaN(parsedPort) ? 3001 : parsedPort,
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  gmailUser: (process.env.GMAIL_USER || '').trim(),
  gmailAppPassword: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, ''),
  mailFromName: (process.env.MAIL_FROM_NAME || 'AmalLink').trim() || 'AmalLink',
  mailReplyTo: (process.env.MAIL_REPLY_TO || '').trim(),
};

export function isMailerConfigured(): boolean {
  return Boolean(serverConfig.gmailUser && serverConfig.gmailAppPassword);
}
