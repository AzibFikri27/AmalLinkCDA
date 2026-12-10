export const MAX_PROOF_BYTES = 3 * 1024 * 1024;

export const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const PROOF_REQUEST_TIMEOUT_MS = 30000;

export interface PaymentProofUploadInput {
  programId: string;
  programTitle: string;
  volunteerName: string;
  file: File;
}

export interface PaymentProofUploadResult {
  ok: boolean;
  fileId?: string;
  webViewLink?: string;
  name?: string;
  error?: string;
}

function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

export function validateProofFile(file: File): string | null {
  if (file.size > MAX_PROOF_BYTES) {
    return 'File is too large. Maximum size is 3 MB.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
    return 'Unsupported file type. Upload a JPEG, PNG, WebP, or PDF.';
  }
  return null;
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function uploadPaymentProof(
  input: PaymentProofUploadInput
): Promise<PaymentProofUploadResult> {
  const clientError = validateProofFile(input.file);
  if (clientError) {
    return { ok: false, error: clientError };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), PROOF_REQUEST_TIMEOUT_MS);

  try {
    const fileBase64 = await fileToBase64(input.file);
    const endpoint = `${getApiBaseUrl()}/api/registrations/payment-proof`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        programId: input.programId,
        programTitle: input.programTitle,
        volunteerName: input.volunteerName,
        fileName: input.file.name,
        mimeType: input.file.type,
        fileBase64,
      }),
      signal: controller.signal,
    });

    let data: {
      ok?: boolean;
      fileId?: string;
      webViewLink?: string;
      name?: string;
      error?: string;
    } | null = null;
    try {
      data = (await response.json()) as {
        ok?: boolean;
        fileId?: string;
        webViewLink?: string;
        name?: string;
        error?: string;
      };
    } catch {
      data = null;
    }

    if (!response.ok || !data?.ok || !data.fileId || !data.webViewLink) {
      return {
        ok: false,
        error: data?.error || 'Could not upload payment proof.',
      };
    }

    return {
      ok: true,
      fileId: data.fileId,
      webViewLink: data.webViewLink,
      name: data.name,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, error: 'Payment proof upload timed out. Please try again.' };
    }
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unable to reach the upload server.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
