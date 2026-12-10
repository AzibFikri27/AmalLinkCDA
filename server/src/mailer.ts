import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { getServerConfig, isMailerConfigured } from './config.js';
import { escapeHtml, type ConfirmationEmailRequest } from './validation.js';

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  const config = getServerConfig();
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: config.gmailUser,
        pass: config.gmailAppPassword,
      },
    });
  }
  return cachedTransporter;
}

export async function verifyMailerConnection(): Promise<void> {
  if (!isMailerConfigured()) {
    console.warn('[mailer] GMAIL_USER or GMAIL_APP_PASSWORD is not set. Confirmation emails will be skipped.');
    return;
  }

  const config = getServerConfig();
  try {
    await getTransporter().verify();
    console.log(`[mailer] Gmail SMTP verified for ${config.gmailUser}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[mailer] Gmail SMTP verification failed: ${message}`);
  }
}

function formatVenueLine(venueName: string, venueAddress: string): string {
  if (venueName && venueAddress) return `${venueName}, ${venueAddress}`;
  return venueName || venueAddress;
}

function buildTextBody(payload: ConfirmationEmailRequest, mailFromName: string): string {
  const venueLine = formatVenueLine(payload.venueName, payload.venueAddress);
  const lines = [
    `Hello ${payload.volunteerName},`,
    '',
    `Thank you for registering as a volunteer for ${payload.programTitle}.`,
    '',
    'Program details:',
    `- Program: ${payload.programTitle}`,
  ];

  if (payload.eventDate) {
    lines.push(`- Date: ${payload.eventDate}`);
  }
  if (venueLine) {
    lines.push(`- Venue: ${venueLine}`);
  }

  lines.push(
    '',
    'If you have any questions or need to update your availability, please reply to this email.',
    '',
    'Regards,',
    mailFromName
  );

  return lines.join('\n');
}

function buildHtmlBody(payload: ConfirmationEmailRequest, mailFromName: string): string {
  const name = escapeHtml(payload.volunteerName);
  const program = escapeHtml(payload.programTitle);
  const eventDate = escapeHtml(payload.eventDate);
  const venueLine = escapeHtml(formatVenueLine(payload.venueName, payload.venueAddress));
  const senderName = escapeHtml(mailFromName);

  const detailRows: string[] = [
    `<tr>
      <td style="padding:8px 0;color:#6f6266;font-size:13px;font-weight:600;width:110px;vertical-align:top;">Program</td>
      <td style="padding:8px 0;color:#2a2124;font-size:15px;font-weight:600;">${program}</td>
    </tr>`,
  ];

  if (eventDate) {
    detailRows.push(
      `<tr>
        <td style="padding:8px 0;color:#6f6266;font-size:13px;font-weight:600;width:110px;vertical-align:top;">Date</td>
        <td style="padding:8px 0;color:#2a2124;font-size:15px;">${eventDate}</td>
      </tr>`
    );
  }

  if (venueLine) {
    detailRows.push(
      `<tr>
        <td style="padding:8px 0;color:#6f6266;font-size:13px;font-weight:600;width:110px;vertical-align:top;">Venue</td>
        <td style="padding:8px 0;color:#2a2124;font-size:15px;">${venueLine}</td>
      </tr>`
    );
  }

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 16px;background-color:#faf6ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2a2124;line-height:1.6;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e6dac7;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background-color:#7a1e3a;padding:20px 28px;color:#ffffff;">
          <p style="margin:0;font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;opacity:0.9;">${senderName}</p>
          <h1 style="margin:6px 0 0;font-size:22px;line-height:1.25;font-weight:600;">Registration confirmed</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <p style="margin:0 0 16px;font-size:16px;">Hello ${name},</p>
          <p style="margin:0 0 20px;font-size:15px;color:#5b4e52;">
            Thank you for registering as a volunteer for <strong style="color:#2a2124;">${program}</strong>. We have received your registration.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#faf6ef;border:1px solid #e6dac7;border-radius:12px;padding:12px 18px;margin-bottom:20px;">
            ${detailRows.join('')}
          </table>
          <p style="margin:0 0 20px;font-size:14px;color:#5b4e52;">
            If you have any questions or need to update your availability, please reply to this email.
          </p>
          <p style="margin:0;font-size:14px;color:#2a2124;">
            Regards,<br />
            <strong>${senderName}</strong>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendRegistrationConfirmationEmail(
  payload: ConfirmationEmailRequest
): Promise<{ messageId: string }> {
  const config = getServerConfig();
  const transporter = getTransporter();
  const safeFromName = config.mailFromName.replace(/"/g, '');
  const subject = `Registration confirmed: ${payload.programTitle}`;

  const info = await transporter.sendMail({
    from: `"${safeFromName}" <${config.gmailUser}>`,
    to: payload.volunteerEmail,
    replyTo: config.mailReplyTo || config.gmailUser,
    subject,
    text: buildTextBody(payload, config.mailFromName),
    html: buildHtmlBody(payload, config.mailFromName),
  });

  return { messageId: info.messageId };
}
