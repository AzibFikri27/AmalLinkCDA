import type { ConfirmationEmailPayload, ConfirmationEmailStatus } from '../types/program';

const EMAIL_REQUEST_TIMEOUT_MS = 10000;

function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

export async function sendConfirmationEmail(
  payload: ConfirmationEmailPayload
): Promise<ConfirmationEmailStatus> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), EMAIL_REQUEST_TIMEOUT_MS);

  try {
    const endpoint = `${getApiBaseUrl()}/api/registrations/confirmation-email`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    let data: { ok?: boolean; sent?: boolean; error?: string } | null = null;
    try {
      data = (await response.json()) as { ok?: boolean; sent?: boolean; error?: string };
    } catch {
      data = null;
    }

    if (!response.ok || !data?.ok || !data?.sent) {
      return {
        sent: false,
        error: data?.error || 'Could not deliver confirmation email.',
      };
    }

    return { sent: true };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { sent: false, error: 'Confirmation email request timed out.' };
    }
    return {
      sent: false,
      error: error instanceof Error ? error.message : 'Unable to reach email server.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
