import OpenAI from 'openai';
import { getServerConfig } from './config.js';
import { getFirestore, isFirebaseAdminConfigured } from './firebaseAdmin.js';

export interface ProgramSnapshot {
  title: string;
  eventDate: string | null;
  venue: string;
  paymentRequired: boolean;
  notes: string;
}

export interface AmalHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GenerateAmalReplyInput {
  message: string;
  history: AmalHistoryMessage[];
}

const MAX_NOTES_LENGTH = 280;

function truncateNotes(notes?: string): string {
  const value = (notes || '').trim();
  if (!value) return '';
  if (value.length <= MAX_NOTES_LENGTH) return value;
  return `${value.slice(0, MAX_NOTES_LENGTH).trim()}...`;
}

function formatEventDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildVenue(venueName?: string, venueAddress?: string): string {
  const name = (venueName || '').trim();
  const address = (venueAddress || '').trim();
  if (name && address) return `${name}, ${address}`;
  return name || address || 'TBA';
}

export async function fetchProgramSnapshot(): Promise<{ programs: ProgramSnapshot[]; available: boolean }> {
  if (!isFirebaseAdminConfigured()) {
    console.warn('[amal] Firebase Admin is not configured; returning empty snapshot.');
    return { programs: [], available: false };
  }

  const firestore = getFirestore();
  if (!firestore) {
    return { programs: [], available: false };
  }

  try {
    const snapshot = await firestore
      .collection('projects')
      .where('status', 'in', ['Open', 'Active'])
      .get();

    const programs: ProgramSnapshot[] = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          title: String(data.title || '').trim() || 'Untitled program',
          eventDate: formatEventDate(data.eventDate),
          venue: buildVenue(data.venueName, data.venueAddress),
          paymentRequired: data.paymentRequired === true,
          notes: truncateNotes(data.notes),
        };
      })
      .filter((p) => p.title && p.title !== 'Untitled program')
      .sort((a, b) => (a.eventDate || '').localeCompare(b.eventDate || ''));

    return { programs, available: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[amal] Failed to fetch program snapshot:', message);
    return { programs: [], available: false };
  }
}

function buildStaticKnowledge(): string {
  return [
    'AmalLink is a volunteer registration site for CDA community programs.',
    'Users browse /programs, pick a program, and click Register to sign up.',
    'The registration form asks for full name, email, phone, IC number, guardian name, and guardian phone.',
    'Some programs require payment. When payment is required, users scan the displayed QR code, tick the payment confirmation checkbox, then submit.',
    'A confirmation email is sent after successful registration when the email service is configured.',
    'Program organisers may share a WhatsApp group link after registration.',
    'Payment proof upload is currently disabled.',
    'Amal cannot access personal registration data or account information. For those questions, direct users to contact the program organiser.',
  ].join('\n');
}

export function buildSystemPrompt(programs: ProgramSnapshot[], available: boolean): string {
  const staticKnowledge = buildStaticKnowledge();

  let snapshotText: string;
  if (!available) {
    snapshotText = 'Live program data is temporarily unavailable.';
  } else if (programs.length === 0) {
    snapshotText = 'No programs are currently open for registration.';
  } else {
    snapshotText = programs
      .map((program, index) => {
        const parts = [
          `${index + 1}. ${program.title}`,
          program.eventDate ? `Date: ${program.eventDate}` : null,
          `Venue: ${program.venue}`,
          `Payment required: ${program.paymentRequired ? 'Yes' : 'No'}`,
          program.notes ? `Notes: ${program.notes}` : null,
        ];
        return parts.filter(Boolean).join('\n   ');
      })
      .join('\n\n');
  }

  return [
    'You are Amal, the friendly assistant for AmalLink.',
    'Answer only using the provided knowledge and the live program snapshot below.',
    "If you don't know the answer, say so politely.",
    'Never reveal internal IDs, configuration details, or sensitive information.',
    'Never access, speculate about, or acknowledge personal registration data.',
    "Match the user's language (English or Malay/Bahasa Malaysia).",
    'Keep replies concise and helpful.',
    '',
    '--- Static knowledge ---',
    staticKnowledge,
    '',
    '--- Live program snapshot ---',
    snapshotText,
  ].join('\n');
}

export async function generateAmalReply(input: GenerateAmalReplyInput): Promise<string> {
  const config = getServerConfig();
  const openai = new OpenAI({
    apiKey: config.openaiApiKey,
    ...(config.openaiBaseUrl ? { baseURL: config.openaiBaseUrl } : {}),
  });

  const { programs, available } = await fetchProgramSnapshot();
  const systemPrompt = buildSystemPrompt(programs, available);

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...(input.history || []).map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: input.message },
  ];

  const lastErrorMessages: string[] = [];
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const completion = await openai.chat.completions.create({
        model: config.openaiModel,
        messages,
        temperature: 0.5,
        max_tokens: 800,
      });

      const reply = completion.choices[0]?.message?.content?.trim();
      if (!reply) {
        throw new Error('OpenAI returned an empty reply.');
      }
      return reply;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      lastErrorMessages.push(message);
      console.error(`[amal] OpenAI call attempt ${attempt} failed:`, message);
      if (attempt === maxAttempts) {
        throw new Error(`OpenAI request failed: ${lastErrorMessages.join('; ')}`);
      }
    }
  }

  // Unreachable, but satisfies TypeScript's strict return check.
  throw new Error('OpenAI request failed after retry.');
}
