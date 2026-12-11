import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ConfirmationEmailStatus, PaymentProofInfo, Program, ProgramQuestion } from '../types/program';
import {
  fetchProgramById,
  fetchProgramQuestions,
  formatEventDate,
  submitRegistration,
} from '../services/programService';
import { sendConfirmationEmail } from '../services/emailService';
import { uploadPaymentProof, validateProofFile } from '../services/paymentProofService';
import { isProgramCompleted } from '../components/ProgramCard';

const EXTERNAL_URL = /^https:\/\/[^\s]+\.[^\s]+$/i;

// Temporarily disabled. Flip to `true` to show the payment proof upload again.
const PAYMENT_PROOF_ENABLED = false;

type ProofStatus = 'idle' | 'uploading' | 'uploaded' | 'error';

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function hasValidUrl(value?: string): value is string {
  return Boolean(value) && EXTERNAL_URL.test(value as string);
}

export function RegisterPage() {
  const { programId = '' } = useParams<{ programId: string }>();
  const [retryCount, setRetryCount] = useState(0);
  const [program, setProgram] = useState<Program | null>(null);
  const [loadingProgram, setLoadingProgram] = useState(true);
  const [programError, setProgramError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ProgramQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [icNumber, setIcNumber] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [emailStatus, setEmailStatus] = useState<ConfirmationEmailStatus | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewingQr, setPreviewingQr] = useState(false);
  const [hasPaid, setHasPaid] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofStatus, setProofStatus] = useState<ProofStatus>('idle');
  const [proofInfo, setProofInfo] = useState<PaymentProofInfo | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);
  const previewDialogRef = useRef<HTMLDivElement>(null);
  const previewOpenButtonRef = useRef<HTMLButtonElement>(null);
  const qrDialogRef = useRef<HTMLDivElement>(null);
  const qrOpenButtonRef = useRef<HTMLButtonElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    setProgram(null);
    setLoadingProgram(true);
    setProgramError(null);
    setQuestions([]);
    setLoadingQuestions(false);
    setQuestionsError(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setIcNumber('');
    setGuardianName('');
    setGuardianPhone('');
    setAnswers({});
    setSubmitError(null);
    setIsSuccess(false);
    setEmailStatus(null);
    setHasPaid(false);
    setProofFile(null);
    setProofStatus('idle');
    setProofInfo(null);
    setProofError(null);
    if (proofInputRef.current) proofInputRef.current.value = '';
    setPreviewingQr(false);

    fetchProgramById(programId)
      .then((data) => {
        if (!isMounted) return;
        setProgram(data);
        if (!data) return;

        setLoadingQuestions(true);
        fetchProgramQuestions(data.id)
          .then((items) => {
            if (!isMounted) return;
            setQuestions(items);
            const initialAnswers: Record<string, string> = {};
            items.forEach((question) => {
              initialAnswers[question.id] = '';
            });
            setAnswers(initialAnswers);
          })
          .catch((error) => {
            if (!isMounted) return;
            setQuestionsError(error instanceof Error ? error.message : 'Could not load form questions.');
          })
          .finally(() => {
            if (isMounted) setLoadingQuestions(false);
          });
      })
      .catch((error) => {
        if (!isMounted) return;
        setProgramError(error instanceof Error ? error.message : 'Unable to load this program.');
      })
      .finally(() => {
        if (isMounted) setLoadingProgram(false);
      });

    return () => {
      isMounted = false;
    };
  }, [programId, retryCount]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = program ? `Register | ${program.title} | AmalLink` : 'Register | AmalLink';
    return () => {
      document.title = previousTitle;
    };
  }, [program]);

  useEffect(() => {
    if (isSuccess) successHeadingRef.current?.focus();
  }, [isSuccess]);

  useEffect(() => {
    if (!previewing) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewing(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const actions = Array.from(
        previewDialogRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []
      );
      const first = actions[0];
      const last = actions[actions.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    previewDialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previewOpenButtonRef.current?.focus();
    };
  }, [previewing]);

  useEffect(() => {
    if (!previewingQr) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewingQr(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const actions = Array.from(
        qrDialogRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []
      );
      const first = actions[0];
      const last = actions[actions.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    qrDialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      qrOpenButtonRef.current?.focus();
    };
  }, [previewingQr]);

  function handleAnswerChange(questionId: string, value: string) {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
  }

  async function startProofUpload(file: File) {
    if (!program) return;

    const fileError = validateProofFile(file);
    if (fileError) {
      setProofFile(null);
      setProofInfo(null);
      setProofStatus('error');
      setProofError(fileError);
      return;
    }

    if (!fullName.trim()) {
      setProofFile(file);
      setProofInfo(null);
      setProofStatus('error');
      setProofError('Please enter your full name above before uploading your payment proof.');
      return;
    }

    setProofFile(file);
    setProofInfo(null);
    setProofStatus('uploading');
    setProofError(null);

    const result = await uploadPaymentProof({
      programId: program.id,
      programTitle: program.title,
      volunteerName: fullName.trim(),
      file,
    });

    if (!isMountedRef.current) return;

    if (!result.ok || !result.fileId || !result.webViewLink) {
      setProofStatus('error');
      setProofError(result.error || 'Could not upload payment proof. Please try again.');
      return;
    }

    setProofInfo({
      fileId: result.fileId,
      webViewLink: result.webViewLink,
      name: result.name || file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    });
    setProofStatus('uploaded');
    setProofError(null);
  }

  function handleProofChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void startProofUpload(file);
  }

  function handleRemoveProof() {
    setProofFile(null);
    setProofInfo(null);
    setProofStatus('idle');
    setProofError(null);
    if (proofInputRef.current) proofInputRef.current.value = '';
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!program) return;
    if (submitting || proofStatus === 'uploading') return;

    if (!fullName.trim()) {
      setSubmitError('Please enter your full name.');
      document.getElementById('reg-fullname')?.focus();
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setSubmitError('Please enter a valid email address.');
      document.getElementById('reg-email')?.focus();
      return;
    }
    if (!phone.trim()) {
      setSubmitError('Please enter your contact phone number.');
      document.getElementById('reg-phone')?.focus();
      return;
    }
    if (!icNumber.trim()) {
      setSubmitError('Please enter your IC number.');
      document.getElementById('reg-ic')?.focus();
      return;
    }
    if (!guardianName.trim()) {
      setSubmitError("Please enter your guardian's name.");
      document.getElementById('reg-guardian-name')?.focus();
      return;
    }
    if (!guardianPhone.trim()) {
      setSubmitError("Please enter your guardian's phone number.");
      document.getElementById('reg-guardian-phone')?.focus();
      return;
    }

    for (const question of questions) {
      if (question.required && !(answers[question.id] || '').trim()) {
        setSubmitError(`Please answer: "${question.label}".`);
        document.getElementById(`question-${question.id}`)?.focus();
        return;
      }
    }

    if (program.paymentRequired === true && !hasPaid) {
      setSubmitError('Please confirm your payment with the checkbox in the payment section before submitting.');
      document.getElementById('payment-confirm')?.focus();
      return;
    }

    if (PAYMENT_PROOF_ENABLED && program.paymentRequired === true && (proofStatus !== 'uploaded' || !proofInfo)) {
      setSubmitError('Please upload your payment proof before submitting.');
      document.getElementById('payment-proof')?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const registration = await submitRegistration({
        projectId: program.id,
        volunteerName: fullName,
        volunteerEmail: email,
        phone,
        icNumber,
        guardianName,
        guardianPhone,
        answers,
        paymentConfirmed: hasPaid ? 'yes' : 'no',
        ...(PAYMENT_PROOF_ENABLED && program.paymentRequired === true && proofInfo ? { paymentProof: proofInfo } : {}),
      });

      const emailResult = await sendConfirmationEmail({
        registrationId: registration.registrationId,
        volunteerName: fullName.trim(),
        volunteerEmail: email.trim().toLowerCase(),
        programTitle: program.title,
        eventDate: formatEventDate(program.eventDate) || '',
        venueName: program.venueName || '',
        venueAddress: program.venueAddress || '',
      });

      setEmailStatus(emailResult);
      setIsSuccess(true);
      window.scrollTo({ top: 0 });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Registration could not be completed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function parseSelectOptions(optionsStr?: string): string[] {
    if (!optionsStr) return [];
    return optionsStr
      .split(/[\r\n,]+/)
      .map((option) => option.trim())
      .filter(Boolean);
  }

  if (loadingProgram) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16" role="status" aria-live="polite">
        <h1 className="text-display text-burgundy-deep">Loading program</h1>
        <p className="mt-4 text-ink-soft">Retrieving program details...</p>
      </div>
    );
  }

  if (programError) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <h1 className="text-display text-burgundy-deep">Unable to load program</h1>
        <div role="alert" className="mt-6 rounded-card border border-burgundy/30 bg-burgundy-wash p-6">
          <p className="break-words text-burgundy-deep">{programError}</p>
          <button
            type="button"
            onClick={() => setRetryCount((value) => value + 1)}
            className="mt-5 min-h-11 rounded-control bg-burgundy px-5 py-2 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep"
          >
            Try again
          </button>
        </div>
        <Link to="/programs" className="mt-5 inline-flex min-h-11 items-center rounded-control font-semibold text-burgundy hover:underline">Back to programs</Link>
      </div>
    );
  }

  if (!program) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <h1 className="text-display text-burgundy-deep">Program not found</h1>
        <p className="mt-4 text-ink-soft">This program may have been removed or the link may be incorrect.</p>
        <Link to="/programs" className="mt-6 inline-flex min-h-11 items-center rounded-control bg-burgundy px-5 py-2.5 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep">Back to programs</Link>
      </div>
    );
  }

  if (isProgramCompleted(program)) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <h1 className="break-words text-display text-burgundy-deep">Registration is closed</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">The program <span className="font-semibold text-ink">{program.title}</span> has been completed and is no longer accepting registrations.</p>
        <Link to="/programs" className="mt-6 inline-flex min-h-11 items-center rounded-control bg-burgundy px-5 py-2.5 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep">Back to programs</Link>
      </div>
    );
  }

  const formattedDate = formatEventDate(program.eventDate);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="mb-8 max-w-3xl">
        <h1 className="break-words text-display text-burgundy-deep">Register for {program.title}</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">Share your contact details to register for this program.</p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
        <aside className="min-w-0 rounded-frame border border-paper-edge bg-paper-deep lg:sticky lg:top-24">
          {program.imageDataUrl && (
            <button
              ref={previewOpenButtonRef}
              type="button"
              onClick={() => setPreviewing(true)}
              aria-label={`View image for ${program.title}`}
              className="group/img block w-full cursor-zoom-in overflow-hidden rounded-t-frame bg-white"
            >
              <img src={program.imageDataUrl} alt={program.title} width="1000" height="563" loading="eager" fetchPriority="high" className="aspect-[16/9] w-full object-contain transition-opacity group-hover/img:opacity-90 group-active/img:opacity-80 motion-reduce:transition-none" />
            </button>
          )}
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="text-[0.8125rem] font-semibold text-accent">Program summary</p>
              <h2 className="mt-2 break-words text-card-title text-ink">{program.title}</h2>
            </div>
            {(formattedDate || program.venueName) && (
              <dl className="space-y-3 border-t border-paper-edge pt-4 text-sm text-ink-soft">
                {formattedDate && <div><dt className="font-semibold text-ink-mute">Next session</dt><dd className="mt-0.5 break-words">{formattedDate}</dd></div>}
                {program.venueName && <div><dt className="font-semibold text-ink-mute">Venue</dt><dd className="mt-0.5 break-words">{program.venueName}{program.venueAddress ? `, ${program.venueAddress}` : ''}</dd></div>}
              </dl>
            )}
            {program.notes && (
              <div className="border-t border-paper-edge pt-4">
                <h3 className="font-sans text-sm font-semibold text-ink-mute">Program notes</h3>
                <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink-soft">{program.notes}</p>
              </div>
            )}
          </div>
        </aside>

        <section aria-label="Registration form" className="min-w-0 rounded-frame border border-paper-edge bg-paper p-5 shadow-elevated sm:p-7">
          {isSuccess ? (
            <div className="space-y-4 py-6 text-center" role="status">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-xl font-bold text-white" aria-hidden="true">&#10003;</div>
              <h2 ref={successHeadingRef} tabIndex={-1} className="text-section text-ink">Registration confirmed</h2>
              <p className="mx-auto max-w-md text-ink-soft">
                Thank you, <span className="font-semibold text-ink">{fullName}</span>. Your registration for <span className="font-semibold text-ink">{program.title}</span> has been received.
              </p>
              {emailStatus?.sent && (
                <p className="mx-auto max-w-md rounded-card border border-accent/25 bg-accent-wash px-4 py-3 text-sm text-ink">
                  A confirmation email has been sent to <span className="font-semibold">{email}</span>.
                </p>
              )}
              {emailStatus && !emailStatus.sent && (
                <p className="mx-auto max-w-md rounded-card border border-paper-edge bg-paper-deep px-4 py-3 text-sm text-ink-soft">
                  Your registration is saved, though we could not send a confirmation email to <span className="font-semibold text-ink">{email}</span> right now. Please keep a note of the program date and venue.
                </p>
              )}
              {hasValidUrl(program.whatsappGroupUrl) && (
                <div className="mx-auto max-w-md rounded-card border border-accent/25 bg-accent-wash px-4 py-4 text-left">
                  <h3 className="text-sm font-semibold text-ink">Join the volunteer group</h3>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">Updates and reminders for this program are shared in the group chat.</p>
                  <a
                    href={program.whatsappGroupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-control bg-burgundy px-5 py-2.5 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep"
                  >
                    Open WhatsApp group
                  </a>
                </div>
              )}
              <div className="flex flex-col justify-center gap-3 pt-4 sm:flex-row">
                <Link to="/programs" className="inline-flex min-h-11 items-center justify-center rounded-control bg-burgundy px-5 py-3 font-semibold text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep">Back to programs</Link>
                <Link to="/programs" className="inline-flex min-h-11 items-center justify-center rounded-control border border-paper-edge px-5 py-3 font-semibold text-ink transition-colors hover:bg-paper-deep active:bg-paper-edge">Register for another program</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl text-ink">Your contact information</h2>
                <div className="mt-5 space-y-4">
                  {submitError && <div role="alert" className="rounded-control border border-burgundy/30 bg-burgundy-wash p-4 text-sm text-burgundy-deep">{submitError}</div>}
                  <div>
                    <label htmlFor="reg-fullname" className="mb-1 block text-sm font-medium text-ink">Full name <span className="text-burgundy" aria-hidden="true">*</span></label>
                    <input id="reg-fullname" name="fullName" autoComplete="name" type="text" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Enter your full name" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                  </div>
                  <div>
                    <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-ink">Email address <span className="text-burgundy" aria-hidden="true">*</span></label>
                    <input id="reg-email" name="email" autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium text-ink">Phone number <span className="text-burgundy" aria-hidden="true">*</span></label>
                    <input id="reg-phone" name="phone" autoComplete="tel" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="e.g. 0123456789" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                  </div>
                  <div>
                    <label htmlFor="reg-ic" className="mb-1 block text-sm font-medium text-ink">IC number <span className="text-burgundy" aria-hidden="true">*</span></label>
                    <input id="reg-ic" name="icNumber" inputMode="numeric" type="text" autoComplete="off" required value={icNumber} onChange={(event) => setIcNumber(event.target.value)} placeholder="e.g. 010203040567" aria-describedby="reg-ic-hint" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                    <p id="reg-ic-hint" className="mt-1 text-sm text-ink-mute">12 digits, without dashes.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-paper-edge pt-5">
                <div>
                  <h2 className="text-xl text-ink">Guardian details</h2>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">We contact your guardian (waris) if there is an emergency during the program.</p>
                </div>
                <div>
                  <label htmlFor="reg-guardian-name" className="mb-1 block text-sm font-medium text-ink">Guardian name <span className="text-burgundy" aria-hidden="true">*</span></label>
                  <input id="reg-guardian-name" name="guardianName" autoComplete="off" type="text" required value={guardianName} onChange={(event) => setGuardianName(event.target.value)} placeholder="Enter your guardian's full name" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                </div>
                <div>
                  <label htmlFor="reg-guardian-phone" className="mb-1 block text-sm font-medium text-ink">Guardian phone number <span className="text-burgundy" aria-hidden="true">*</span></label>
                  <input id="reg-guardian-phone" name="guardianPhone" autoComplete="tel" type="tel" required value={guardianPhone} onChange={(event) => setGuardianPhone(event.target.value)} placeholder="e.g. 0123456789" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                </div>
              </div>

              {loadingQuestions && <p className="py-4 text-sm text-ink-soft" role="status" aria-live="polite">Loading program-specific questions...</p>}
              {questionsError && <div className="rounded-control border border-burgundy/30 bg-burgundy-wash p-3 text-sm text-burgundy-deep" role="alert">Program questions could not be loaded. You can still submit your contact information. {questionsError}</div>}
              {questions.length > 0 && (
                <div className="space-y-4 border-t border-paper-edge pt-5">
                  <h2 className="text-xl text-ink">Program requirements</h2>
                  {questions.map((question) => {
                    const fieldId = `question-${question.id}`;
                    const options = parseSelectOptions(question.options);
                    return (
                      <div key={question.id}>
                        <label htmlFor={fieldId} className="mb-1 block text-sm font-medium text-ink">{question.label}{' '}{question.required && <span className="text-burgundy" aria-hidden="true">*</span>}</label>
                        {question.type === 'select' ? (
                          <select id={fieldId} required={question.required} value={answers[question.id] || ''} onChange={(event) => handleAnswerChange(question.id, event.target.value)} className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink focus:border-burgundy">
                            <option value="">Select an option</option>
                            {options.map((option) => <option key={option} value={option}>{option}</option>)}
                          </select>
                        ) : question.type === 'textarea' ? (
                          <textarea id={fieldId} rows={3} required={question.required} value={answers[question.id] || ''} onChange={(event) => handleAnswerChange(question.id, event.target.value)} placeholder="Your answer" className="w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                        ) : question.type === 'number' ? (
                          <input id={fieldId} type="number" required={question.required} value={answers[question.id] || ''} onChange={(event) => handleAnswerChange(question.id, event.target.value)} placeholder="0" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                        ) : question.type === 'date' ? (
                          <input id={fieldId} type="date" required={question.required} value={answers[question.id] || ''} onChange={(event) => handleAnswerChange(question.id, event.target.value)} className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink focus:border-burgundy" />
                        ) : question.type === 'checkbox' ? (
                          <div className="flex min-h-11 items-center gap-3 pt-1">
                            <input id={fieldId} type="checkbox" checked={answers[question.id] === 'yes'} onChange={(event) => handleAnswerChange(question.id, event.target.checked ? 'yes' : 'no')} className="h-6 w-6 shrink-0 rounded border-paper-edge accent-burgundy" />
                            <span className="text-sm text-ink">Yes, confirm</span>
                          </div>
                        ) : (
                          <input id={fieldId} type="text" required={question.required} value={answers[question.id] || ''} onChange={(event) => handleAnswerChange(question.id, event.target.value)} placeholder="Your answer" className="min-h-11 w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {program.paymentRequired && (
                <section
                  aria-labelledby="payment-section-heading"
                  aria-describedby="payment-section-note"
                  className="space-y-4 border-t border-paper-edge pt-5"
                >
                  <h2 id="payment-section-heading" className="text-xl text-ink">
                    Pay before you submit
                  </h2>
                  {program.paymentQrDataUrl ? (
                    <div className="flex flex-col items-center gap-2">
                      <button
                        ref={qrOpenButtonRef}
                        type="button"
                        onClick={() => setPreviewingQr(true)}
                        aria-label={`Enlarge payment QR code for ${program.title}`}
                        className="group/qr w-56 max-w-full cursor-zoom-in rounded-card"
                      >
                        <img
                          src={program.paymentQrDataUrl}
                          alt={`Payment QR code for ${program.title}`}
                          width={224}
                          height={224}
                          loading="lazy"
                          className="h-auto w-full rounded-card border border-paper-edge bg-white object-contain transition-opacity group-hover/qr:opacity-90 group-active/qr:opacity-80 motion-reduce:transition-none"
                        />
                      </button>
                      <p className="text-sm text-ink-mute">Tap the QR to enlarge it before scanning.</p>
                    </div>
                  ) : (
                    <p className="text-sm leading-6 text-ink-soft">
                      Payment details are not available yet. Please contact the organiser before submitting.
                    </p>
                  )}
                  {program.paymentInstructions && (
                    <p className="whitespace-pre-line break-words text-sm leading-6 text-ink-soft">
                      {program.paymentInstructions}
                    </p>
                  )}
                  <div className="rounded-card border border-paper-edge bg-paper-deep p-4">
                    <label htmlFor="payment-confirm" className="flex cursor-pointer items-start gap-3">
                      <input
                        id="payment-confirm"
                        type="checkbox"
                        checked={hasPaid}
                        onChange={(event) => setHasPaid(event.target.checked)}
                        aria-describedby="payment-confirm-hint"
                        className="mt-0.5 h-6 w-6 shrink-0 rounded border-paper-edge accent-burgundy"
                      />
                      <span className="text-sm font-medium text-ink">
                        I have completed the payment for this program.
                      </span>
                    </label>
                    <p id="payment-confirm-hint" className="mt-2 pl-9 text-sm leading-6 text-ink-soft">
                      {hasPaid
                        ? 'Thanks. Your registration will be marked as paid, pending the organiser review.'
                        : 'Tick this after paying. Registration cannot be submitted until you confirm.'}
                    </p>
                  </div>

                  {PAYMENT_PROOF_ENABLED && (
                  <div className="rounded-card border border-paper-edge bg-paper-deep p-4">
                    <p className="text-sm font-medium text-ink">
                      Payment proof <span className="text-burgundy" aria-hidden="true">*</span>
                    </p>
                    <p id="payment-proof-hint" className="mt-1 text-sm leading-6 text-ink-soft">
                      Upload a screenshot or receipt of your payment (JPEG, PNG, WebP, or PDF, up to 3 MB).
                      {' '}Enter your full name above before uploading, since it is used in the file name.
                    </p>

                    <input
                      ref={proofInputRef}
                      id="payment-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleProofChange}
                      disabled={proofStatus === 'uploading'}
                      aria-describedby="payment-proof-hint payment-proof-status"
                      className="mt-3 block min-h-11 w-full cursor-pointer rounded-control border border-paper-edge bg-white px-3 py-2.5 text-sm text-ink file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-control file:border-0 file:bg-burgundy file:px-4 file:py-1.5 file:font-semibold file:text-white hover:file:bg-burgundy-deep disabled:opacity-60 motion-reduce:transition-none"
                    />

                    <div id="payment-proof-status" className="mt-3">
                      {proofStatus === 'uploading' && (
                        <p role="status" aria-live="polite" className="text-sm text-ink-soft">
                          Uploading {proofFile?.name ?? 'file'}...
                        </p>
                      )}
                      {proofStatus === 'uploaded' && proofInfo && (
                        <div role="status" aria-live="polite" className="rounded-control border border-accent/25 bg-accent-wash px-3 py-3">
                          <p className="break-words text-sm text-ink">
                            Uploaded: <span className="font-semibold">{proofInfo.name}</span>{' '}
                            <span className="text-ink-mute">({formatFileSize(proofInfo.sizeBytes)})</span>
                          </p>
                          <div className="mt-2 flex flex-wrap gap-3">
                            <a
                              href={proofInfo.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 items-center rounded-control font-semibold text-burgundy hover:underline"
                            >
                              View file
                            </a>
                            <button
                              type="button"
                              onClick={handleRemoveProof}
                              className="inline-flex min-h-11 items-center rounded-control font-semibold text-ink transition-colors hover:text-burgundy"
                            >
                              Replace
                            </button>
                          </div>
                        </div>
                      )}
                      {proofStatus === 'error' && (
                        <div role="alert" className="rounded-control border border-burgundy/30 bg-burgundy-wash px-3 py-3">
                          <p className="break-words text-sm text-burgundy-deep">{proofError}</p>
                          {proofFile && proofError !== 'Please enter your full name above before uploading your payment proof.' && (
                            <button
                              type="button"
                              onClick={() => void startProofUpload(proofFile)}
                              className="mt-2 inline-flex min-h-11 items-center rounded-control font-semibold text-burgundy hover:underline"
                            >
                              Retry upload
                            </button>
                          )}
                          <p className="mt-2 text-sm text-ink-soft">
                            Still having trouble? Contact the organiser and keep your receipt.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  <p id="payment-section-note" className="text-sm text-ink-mute">
                    Registration is confirmed only after payment. This form does not collect or confirm payments.
                  </p>
                </section>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-paper-edge pt-5 sm:flex-row sm:justify-end">
                <Link to="/programs" className="inline-flex min-h-11 items-center justify-center rounded-control border border-paper-edge px-5 py-2.5 font-medium text-ink transition-colors hover:bg-paper-deep active:bg-paper-edge">Cancel</Link>
                <button type="submit" disabled={submitting || proofStatus === 'uploading'} className="flex min-h-11 items-center justify-center gap-2 rounded-control bg-burgundy px-6 py-2.5 font-medium text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep disabled:opacity-60">{submitting ? 'Submitting...' : 'Submit registration'}</button>
              </div>
              {PAYMENT_PROOF_ENABLED && program.paymentRequired && proofStatus === 'uploading' && (
                <p role="status" aria-live="polite" className="text-right text-sm text-ink-mute">
                  Submit is paused until your payment proof finishes uploading.
                </p>
              )}
            </form>
          )}
        </section>
      </div>

      {previewing && program.imageDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 sm:p-8"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewing(false);
          }}
        >
          <div
            ref={previewDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Image preview: ${program.title}`}
            tabIndex={-1}
            className="relative flex max-h-full w-full max-w-4xl flex-col rounded-card bg-paper p-2 shadow-elevated"
          >
            <button
              type="button"
              onClick={() => setPreviewing(false)}
              aria-label="Close image preview"
              className="absolute right-3 top-3 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-paper/90 text-burgundy transition-colors hover:bg-burgundy-wash active:bg-paper-edge"
            >
              <span aria-hidden="true" className="text-2xl leading-none">&times;</span>
            </button>
            <img src={program.imageDataUrl} alt={program.title} width="1000" height="563" className="max-h-[calc(100dvh-5rem)] w-full rounded-card object-contain" />
            <p className="px-2 pb-1 pt-2 text-center text-sm font-semibold text-ink-soft">{program.title}</p>
          </div>
        </div>
      )}

      {previewingQr && program.paymentQrDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 sm:p-8"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewingQr(false);
          }}
        >
          <div
            ref={qrDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Payment QR code: ${program.title}`}
            tabIndex={-1}
            className="relative flex max-h-full w-full max-w-md flex-col rounded-card bg-paper p-2 shadow-elevated"
          >
            <button
              type="button"
              onClick={() => setPreviewingQr(false)}
              aria-label="Close QR code preview"
              className="absolute right-3 top-3 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-paper/90 text-burgundy transition-colors hover:bg-burgundy-wash active:bg-paper-edge"
            >
              <span aria-hidden="true" className="text-2xl leading-none">&times;</span>
            </button>
            <img
              src={program.paymentQrDataUrl}
              alt={`Payment QR code for ${program.title}`}
              width={224}
              height={224}
              className="h-auto max-h-[calc(100dvh-7rem)] w-full rounded-card bg-white object-contain"
            />
            <p className="px-2 pb-1 pt-2 text-center text-sm font-semibold text-ink-soft">
              Scan to pay for {program.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
