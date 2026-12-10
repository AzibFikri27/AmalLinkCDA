export interface ConfirmationEmailRequest {
  registrationId: string;
  volunteerName: string;
  volunteerEmail: string;
  programTitle: string;
  eventDate: string;
  venueName: string;
  venueAddress: string;
}

type ValidationResult =
  | { ok: true; data: ConfirmationEmailRequest }
  | { ok: false; error: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeSingleLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function validateConfirmationPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' };
  }

  const record = body as Record<string, unknown>;
  const registrationId = sanitizeSingleLine(record.registrationId, 128);
  const volunteerName = sanitizeSingleLine(record.volunteerName, 120);
  const volunteerEmail = sanitizeSingleLine(record.volunteerEmail, 254).toLowerCase();
  const programTitle = sanitizeSingleLine(record.programTitle, 200);
  const eventDate = sanitizeSingleLine(record.eventDate, 100);
  const venueName = sanitizeSingleLine(record.venueName, 200);
  const venueAddress = sanitizeSingleLine(record.venueAddress, 300);

  if (!registrationId) {
    return { ok: false, error: 'Missing registrationId.' };
  }
  if (!volunteerName) {
    return { ok: false, error: 'Missing volunteerName.' };
  }
  if (!volunteerEmail || !EMAIL_REGEX.test(volunteerEmail)) {
    return { ok: false, error: 'Invalid volunteerEmail.' };
  }
  if (!programTitle) {
    return { ok: false, error: 'Missing programTitle.' };
  }

  return {
    ok: true,
    data: {
      registrationId,
      volunteerName,
      volunteerEmail,
      programTitle,
      eventDate,
      venueName,
      venueAddress,
    },
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
