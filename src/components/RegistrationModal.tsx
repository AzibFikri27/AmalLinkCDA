import { useEffect, useState, useRef } from 'react';
import type { Program, ProgramQuestion } from '../types/program';
import { fetchProgramQuestions, submitRegistration, formatEventDate } from '../services/programService';

interface RegistrationModalProps {
  program: Program | null;
  isOpen: boolean;
  onClose: () => void;
}

export function RegistrationModal({ program, isOpen, onClose }: RegistrationModalProps) {
  const [questions, setQuestions] = useState<ProgramQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !program) {
      setQuestions([]);
      setFullName('');
      setEmail('');
      setPhone('');
      setAnswers({});
      setSubmitError(null);
      setIsSuccess(false);
      return;
    }

    let isMounted = true;
    setLoadingQuestions(true);
    setQuestionsError(null);

    fetchProgramQuestions(program.id)
      .then((data) => {
        if (!isMounted) return;
        setQuestions(data);
        const initialAnswers: Record<string, string> = {};
        data.forEach((q) => {
          initialAnswers[q.id] = '';
        });
        setAnswers(initialAnswers);
      })
      .catch((err) => {
        if (!isMounted) return;
        setQuestionsError(err instanceof Error ? err.message : 'Could not load form questions.');
      })
      .finally(() => {
        if (isMounted) setLoadingQuestions(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, program]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !modalRef.current) return;

      const focusable = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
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
    const focusTimer = window.setTimeout(() => {
      (firstInputRef.current ?? modalRef.current)?.focus();
    }, 50);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen || !program) return null;

  function handleAnswerChange(questionId: string, value: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!program) return;

    if (!fullName.trim()) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (!phone.trim()) {
      setSubmitError('Please enter your contact phone number.');
      return;
    }

    for (const question of questions) {
      if (question.required) {
        const val = (answers[question.id] || '').trim();
        if (!val) {
          setSubmitError(`Please answer: "${question.label}".`);
          return;
        }
      }
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await submitRegistration({
        projectId: program.id,
        volunteerName: fullName,
        volunteerEmail: email,
        phone,
        answers,
      });
      setIsSuccess(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Registration could not be completed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function parseSelectOptions(optionsStr?: string): string[] {
    if (!optionsStr) return [];
    return optionsStr
      .split(/[\r\n,]+/)
      .map((opt) => opt.trim())
      .filter(Boolean);
  }

  const formattedEventDate = formatEventDate(program.eventDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto overscroll-contain bg-ink/60 sm:items-center sm:p-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-title"
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-frame border border-paper-edge bg-paper pb-[env(safe-area-inset-bottom)] text-ink shadow-elevated sm:max-h-[calc(100dvh-3rem)] sm:rounded-frame sm:pb-0"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-paper-edge bg-paper-deep px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h2 id="registration-title" className="text-xl text-ink">
              Register for {program.title}
            </h2>
            <div className="mt-1.5 space-y-0.5 text-sm text-ink-soft">
              {formattedEventDate && (
                <p>
                  <span className="text-[0.8125rem] font-semibold text-ink-mute">Next session:</span> {formattedEventDate}
                </p>
              )}
              {program.venueName && (
                <p>
                  <span className="text-[0.8125rem] font-semibold text-ink-mute">Venue:</span> {program.venueName}
                  {program.venueAddress ? `, ${program.venueAddress}` : ''}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration dialog"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-control text-burgundy transition-colors hover:bg-burgundy-wash active:bg-paper-edge"
          >
            <span aria-hidden="true" className="text-xl leading-none">&times;</span>
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain p-5 scroll-pb-24 sm:p-6">
          {isSuccess ? (
            <div className="space-y-4 py-6 text-center" role="status">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-xl font-bold text-white" aria-hidden="true">
                &#10003;
              </div>
              <h3 className="text-xl text-ink">Registration Confirmed</h3>
              <p className="mx-auto max-w-md text-ink-soft">
                Thank you, <span className="font-semibold text-ink">{fullName}</span>. Your registration for <span className="font-semibold text-ink">{program.title}</span> has been received.
              </p>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-burgundy px-6 py-3 font-medium text-white transition-colors hover:bg-burgundy-deep active:bg-burgundy-deep"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError && (
                <div
                  role="alert"
                  className="rounded-control border border-burgundy/30 bg-burgundy-wash p-4 text-sm text-burgundy-deep"
                >
                  {submitError}
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-display text-base font-semibold leading-normal text-ink">
                  Your Contact Information
                </h3>

                <div>
                  <label htmlFor="reg-fullname" className="mb-1 block text-sm font-medium text-ink">
                    Full Name <span className="text-burgundy" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={firstInputRef}
                    id="reg-fullname"
                    name="fullName"
                    autoComplete="name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-ink">
                    Email Address <span className="text-burgundy" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    autoComplete="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                  />
                </div>

                <div>
                  <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium text-ink">
                    Phone Number <span className="text-burgundy" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    name="phone"
                    autoComplete="tel"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0123456789"
                    className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                  />
                </div>
              </div>

              {loadingQuestions && (
                <div className="py-4 text-center text-sm text-ink-soft" aria-live="polite">
                  Loading program specific questions...
                </div>
              )}

              {questionsError && (
                <div className="rounded-control border border-burgundy/30 bg-burgundy-wash p-3 text-sm text-burgundy-deep" role="alert">
                  {questionsError}
                </div>
              )}

              {questions.length > 0 && (
                <div className="space-y-4 border-t border-paper-edge pt-5">
                  <h3 className="font-display text-base font-semibold leading-normal text-ink">
                    Program Requirements
                  </h3>

                  {questions.map((q) => {
                    const fieldId = `question-${q.id}`;
                    const options = parseSelectOptions(q.options);

                    return (
                      <div key={q.id}>
                        <label htmlFor={fieldId} className="mb-1 block text-sm font-medium text-ink">
                          {q.label}{' '}
                          {q.required && (
                            <span className="text-burgundy" aria-hidden="true">
                              *
                            </span>
                          )}
                        </label>

                        {q.type === 'select' ? (
                          <select
                            id={fieldId}
                            required={q.required}
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink focus:border-burgundy"
                          >
                            <option value="">Select an option</option>
                            {options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : q.type === 'textarea' ? (
                          <textarea
                            id={fieldId}
                            rows={3}
                            required={q.required}
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            placeholder="Your answer"
                            className="w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                          />
                        ) : q.type === 'number' ? (
                          <input
                            id={fieldId}
                            type="number"
                            required={q.required}
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            placeholder="0"
                            className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                          />
                        ) : q.type === 'date' ? (
                          <input
                            id={fieldId}
                            type="date"
                            required={q.required}
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink focus:border-burgundy"
                          />
                        ) : q.type === 'checkbox' ? (
                          <div className="flex items-center gap-3 pt-1">
                            <input
                              id={fieldId}
                              type="checkbox"
                              checked={answers[q.id] === 'yes'}
                              onChange={(e) => handleAnswerChange(q.id, e.target.checked ? 'yes' : 'no')}
                              className="h-6 w-6 shrink-0 rounded border-paper-edge accent-burgundy"
                            />
                            <span className="text-sm text-ink">Yes, confirm</span>
                          </div>
                        ) : (
                          <input
                            id={fieldId}
                            type="text"
                            required={q.required}
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            placeholder="Your answer"
                            className="min-h-[44px] w-full rounded-card border border-paper-edge bg-white px-3.5 py-2.5 text-ink placeholder:text-ink-mute focus:border-burgundy"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-6 flex flex-col-reverse gap-3 border-t border-paper-edge bg-paper px-5 py-4 sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="min-h-[44px] rounded-control border border-paper-edge px-5 py-2.5 font-medium text-ink transition-colors hover:bg-paper-deep disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-control bg-burgundy px-6 py-2.5 font-medium text-white transition-colors hover:bg-burgundy-deep disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
