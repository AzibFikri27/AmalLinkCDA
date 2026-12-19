export interface Program {
  id: string;
  title: string;
  venueName?: string;
  venueAddress?: string;
  eventDate?: string;
  status: 'Active' | 'Draft' | 'Completed' | 'Cancelled' | 'Open' | string;
  targetBudget?: number | null;
  notes?: string;
  // Optional 16:9 image; when missing, cards use imageDataUrl poster fallback.
  heroImageDataUrl?: string;
  imageDataUrl?: string;
  paymentRequired?: boolean;
  paymentQrDataUrl?: string;
  paymentInstructions?: string;
  whatsappGroupUrl?: string;
  materialsDriveUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type QuestionType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox' | string;

export interface ProgramQuestion {
  id: string;
  projectId: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options?: string;
  order: number;
}

export interface PaymentProofInfo {
  fileId: string;
  webViewLink: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface RegistrationInput {
  projectId: string;
  volunteerName: string;
  volunteerEmail: string;
  phone: string;
  icNumber: string;
  guardianName: string;
  guardianPhone: string;
  answers: Record<string, string>;
  paymentConfirmed?: 'yes' | 'no';
  paymentProof?: PaymentProofInfo;
}

export interface RegistrationRecord extends RegistrationInput {
  id: string;
  registeredAt: string;
}

export interface ConfirmationEmailPayload {
  registrationId: string;
  volunteerName: string;
  volunteerEmail: string;
  programTitle: string;
  eventDate?: string;
  venueName?: string;
  venueAddress?: string;
}

export interface ConfirmationEmailStatus {
  sent: boolean;
  error?: string;
}

