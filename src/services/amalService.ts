import type { AmalChatRequest, AmalChatResponse, AmalMessage } from '../types/amal';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function getApiUrl(path: string): string {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

export interface SendAmalMessageResult {
  ok: true;
  reply: string;
}

export interface SendAmalMessageError {
  ok: false;
  error: string;
  status: number;
}

export async function sendAmalMessage(
  message: string,
  history: Pick<AmalMessage, 'role' | 'content'>[]
): Promise<SendAmalMessageResult | SendAmalMessageError> {
  const payload: AmalChatRequest = {
    message: message.trim(),
    history: history.slice(-10),
  };

  const response = await fetch(getApiUrl('/api/amal/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorText = 'Amal could not respond right now. Please try again in a moment.';
    try {
      const errorBody = (await response.json()) as { error?: string };
      if (errorBody.error) {
        errorText = errorBody.error;
      }
    } catch {
      // Use default error text
    }

    if (response.status === 503) {
      errorText = 'Amal is not available right now.';
    } else if (response.status === 429) {
      errorText = 'Too many messages. Please try again later.';
    }

    return { ok: false, error: errorText, status: response.status };
  }

  const data = (await response.json()) as AmalChatResponse;
  return { ok: true, reply: data.reply };
}
