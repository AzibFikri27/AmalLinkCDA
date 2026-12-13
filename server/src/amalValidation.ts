export interface AmalChatRequest {
  message: string;
  history: AmalHistoryMessage[];
}

export interface AmalHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

type ValidationResult =
  | { ok: true; data: AmalChatRequest }
  | { ok: false; error: string };

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 10;
const MAX_HISTORY_MESSAGE_LENGTH = 2000;
const ALLOWED_ROLES = new Set(['user', 'assistant']);

function sanitizeString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function isValidHistoryItem(item: unknown): item is AmalHistoryMessage {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;
  const role = typeof record.role === 'string' ? record.role : '';
  const content = typeof record.content === 'string' ? record.content : '';
  return ALLOWED_ROLES.has(role) && content.length <= MAX_HISTORY_MESSAGE_LENGTH;
}

export function validateAmalChatPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' };
  }

  const record = body as Record<string, unknown>;
  const message = sanitizeString(record.message, MAX_MESSAGE_LENGTH);

  if (!message) {
    return { ok: false, error: 'Missing or empty message.' };
  }

  let history: AmalHistoryMessage[] = [];
  if (record.history !== undefined) {
    if (!Array.isArray(record.history)) {
      return { ok: false, error: 'History must be an array.' };
    }
    if (record.history.length > MAX_HISTORY_LENGTH) {
      return { ok: false, error: `History cannot exceed ${MAX_HISTORY_LENGTH} messages.` };
    }
    for (const item of record.history) {
      if (!isValidHistoryItem(item)) {
        return { ok: false, error: 'Invalid history message.' };
      }
      history.push({ role: item.role, content: item.content.trim() });
    }
  }

  return {
    ok: true,
    data: { message, history },
  };
}
