import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { sendAmalMessage } from '../services/amalService';
import type { AmalMessage } from '../types/amal';

const WELCOME_MESSAGE: AmalMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi, saya Amal. Ada apa-apa saya boleh bantu tentang AmalLink?',
};

function generateMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Exit transition is 200ms; 20ms of slack matches SplashScreen. */
const TRANSITION_MS = 220;

export function AmalChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPanelMounted, setIsPanelMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<AmalMessage[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasOpenedRef = useRef(false);

  const isAtBottomRef = useRef(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const threshold = 24;
    isAtBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
  };

  const scrollToBottom = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    // The CSS reduced-motion block cannot reach a programmatic behaviour, so
    // the match is made here or this glide would still run for those users.
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    container.scrollTo({ top: container.scrollHeight, behavior });
  };

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      scrollToBottom();
    }
  }, [isOpen]);

  useEffect(() => {
    if (messagesEndRef.current && isAtBottomRef.current) {
      scrollToBottom();
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      hasOpenedRef.current = true;
      return;
    }
    if (hasOpenedRef.current) toggleRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    setIsPanelMounted(true);
    // Mounting with the closed classes and flipping them on the next frame is what
    // makes the entry transition run instead of being painted away in one commit.
    const frame = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen || !isPanelMounted) return;

    setIsVisible(false);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setIsPanelMounted(false);
    };

    const panel = panelRef.current;
    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target === panel) finish();
    };

    panel?.addEventListener('transitionend', handleTransitionEnd);
    const timer = setTimeout(finish, TRANSITION_MS);

    return () => {
      done = true;
      clearTimeout(timer);
      panel?.removeEventListener('transitionend', handleTransitionEnd);
    };
  }, [isOpen, isPanelMounted]);

  const submitMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMessage: AmalMessage = { id: generateMessageId(), role: 'user', content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setError(null);
    setIsLoading(true);

    const historyForRequest = [...messages.slice(-9), userMessage].map(({ role, content }) => ({
      role,
      content,
    }));

    const result = await sendAmalMessage(trimmed, historyForRequest);

    setIsLoading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: generateMessageId(), role: 'assistant', content: result.reply },
    ]);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitMessage(inputValue);
  };

  const handleRetry = () => {
    const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user');
    if (lastUserMessage) {
      submitMessage(lastUserMessage.content);
    }
  };

  const bubbleClass = useMemo(
    () => ({
      user: 'self-end rounded-2xl rounded-tr-md bg-burgundy text-white px-4 py-2.5',
      assistant: 'self-start rounded-2xl rounded-tl-md bg-paper-deep text-ink px-4 py-2.5',
      error: 'self-start rounded-2xl rounded-tl-md bg-burgundy-wash border border-burgundy/20 text-burgundy-deep px-4 py-3',
    }),
    []
  );

  return (
    <>
      {/* A round icon button, not a text pill: a floating text label competed with
          every page's hero CTA, while a small speech button is the expected chat
          affordance and leaves the shell calm. The name lives in aria-label. */}
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Chat with Amal"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={isOpen ? panelId : undefined}
        aria-hidden={isOpen || undefined}
        data-visible={isOpen}
        className={`fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy text-white shadow-elevated transition-[opacity,transform] duration-200 ease-out hover:bg-burgundy-deep active:scale-[0.98] motion-reduce:transition-none md:bottom-6 ${
          isOpen ? 'pointer-events-none scale-90 opacity-0' : 'scale-100 opacity-100'
        } bottom-[calc(5.25rem+env(safe-area-inset-bottom))]`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      {isPanelMounted && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label="Amal chat"
          data-visible={isVisible}
          className={`fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex max-h-[80vh] origin-bottom flex-col overflow-hidden rounded-frame border border-paper-edge bg-paper shadow-elevated transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none md:bottom-6 md:right-6 md:left-auto md:w-[24rem] ${
            isVisible
              ? 'translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-2.5 scale-95 opacity-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-paper-edge px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-burgundy text-white">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <div>
                <p className="font-semibold text-ink">Amal AI</p>
                <p className="text-xs text-ink-soft">Assistant AmalLink</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-paper-deep active:bg-paper-edge"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" />
                <path d="M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[85%] text-sm leading-relaxed ${
                  message.role === 'user' ? bubbleClass.user : bubbleClass.assistant
                }`}
              >
                {message.content}
              </div>
            ))}

            {isLoading && (
              <div className={`${bubbleClass.assistant} flex items-center gap-1.5`}>
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-mute" style={{ animationDelay: '0ms' }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-mute" style={{ animationDelay: '120ms' }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-mute" style={{ animationDelay: '240ms' }} />
              </div>
            )}

            {error && (
              <div className={bubbleClass.error}>
                <p className="text-sm">{error}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-burgundy hover:underline"
                >
                  Try again
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-paper-edge p-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder="Type a message..."
                disabled={isLoading}
                className="min-h-11 flex-1 rounded-full border border-paper-edge bg-paper-soft px-4 text-sm text-ink placeholder:text-ink-mute focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/20 disabled:bg-paper-deep"
              />
              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-burgundy text-white transition-colors hover:bg-burgundy-deep disabled:bg-paper-edge disabled:text-ink-mute"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2 11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
