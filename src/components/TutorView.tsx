import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bookmark, Copy, RotateCcw, Send } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorBanner } from './ErrorBanner';
import type { ChatMessage, DashboardData, LaunchContext } from '../types/learning';

interface TutorViewProps {
  data: DashboardData;
  launchContext: LaunchContext | null;
  onDataChange: () => Promise<void>;
  showToast: (message: string) => void;
}

const STYLES = [
  'Clear & Step-by-Step',
  'Simple Analogy',
  'Exam-Ready Summary',
  'Code & Worked Examples',
];

const STARTER_PROMPTS: Record<string, string[]> = {
  cs: [
    'Explain how Dijkstra’s algorithm finds the shortest path step by step.',
    'When should I use a linked list instead of an array?',
  ],
  'data-ai': [
    'What is the bias-variance tradeoff in machine learning?',
    'Explain L1 vs L2 regularization with a practical example.',
  ],
  math: [
    'Walk me through Bayes’ Theorem using a medical test example.',
    'Give me the geometric intuition behind the chain rule.',
  ],
  physics: [
    'Why does a glass prism split white light into colors?',
    'How do I draw an accurate free-body diagram on an incline?',
  ],
  biology: [
    'Summarize how ATP is produced across cellular respiration stages.',
    'Contrast diffusion, osmosis, and active transport.',
  ],
  comm: [
    'How should I structure a concise capstone executive summary?',
    'Rewrite this problem statement so it sounds sharper and clearer.',
  ],
};

export function TutorView({ data, launchContext, onDataChange, showToast }: TutorViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(data.chatMessages);
  const [subjectId, setSubjectId] = useState(launchContext?.subjectId || data.subjects[0]?.id || 'cs');
  const [style, setStyle] = useState(STYLES[0]);
  const [draft, setDraft] = useState(
    launchContext?.topic ? `Please explain "${launchContext.topic}" clearly with a practical example.` : ''
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages(data.chatMessages);
  }, [data.chatMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setSending(true);
    setError(null);
    setLastFailedMessage(null);
    const optimisticId = -Date.now();
    const optimisticUser: ChatMessage = {
      id: optimisticId,
      sessionId: 'default',
      role: 'user',
      content: clean,
      subjectId,
      style,
      bookmarked: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setDraft('');

    try {
      const res = await api.sendChat({ message: clean, subjectId, style, sessionId: 'default' });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        res.userMessage,
        res.assistantMessage,
      ]);
      void onDataChange();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setLastFailedMessage(clean);
      setError(err instanceof Error ? err.message : 'Unable to get a response from the AI tutor.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleBookmark = async (msg: ChatMessage) => {
    if (msg.id < 0) return;
    try {
      const res = await api.toggleBookmark(msg.id);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, bookmarked: res.bookmarked } : m)));
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update bookmark.');
    }
  };

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      showToast('Copied response to clipboard.');
    } catch {
      showToast('Copy unavailable in this browser.');
    }
  };

  const handleReset = async () => {
    try {
      await api.clearChat('default');
      await onDataChange();
      setError(null);
      showToast('Started a fresh tutor conversation.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clear conversation.');
    }
  };

  const visibleMessages = onlyBookmarked ? messages.filter((m) => m.bookmarked) : messages;
  const prompts = STARTER_PROMPTS[subjectId] || STARTER_PROMPTS.cs;

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Toolbar */}
      <div className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-ink-500 dark:text-slate-400">
            <span>Subject</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-xs font-medium text-ink-950 dark:text-slate-100 focus:outline-none"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-ink-500 dark:text-slate-400">
            <span>Style</span>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-xs font-medium text-ink-950 dark:text-slate-100 focus:outline-none"
            >
              {STYLES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              onlyBookmarked
                ? 'border-ink-950 dark:border-slate-200 bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950'
                : 'border-surface-border dark:border-slate-700 text-ink-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            {onlyBookmarked ? 'Showing saved' : 'Saved replies'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            New thread
          </button>
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] flex flex-col min-h-[480px] max-h-[65vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {visibleMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center py-16 text-center">
              <p className="text-sm text-ink-500 dark:text-slate-400">
                No bookmarked tutor replies yet. Click the bookmark icon under any answer to keep it here.
              </p>
            </div>
          ) : (
            visibleMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3 ${
                      isUser
                        ? 'bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-sm leading-relaxed'
                        : 'bg-surface-canvas dark:bg-[#1a1f2b] text-ink-950 dark:text-slate-100 border border-surface-border dark:border-slate-700/80'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="leap-prose">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center gap-3 px-1 text-[11px] text-ink-500 dark:text-slate-400">
                    <span>{isUser ? 'You' : 'LEAP Scholar'}</span>
                    {!isUser && msg.id > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.content)}
                          className="inline-flex items-center gap-1 hover:text-ink-950 dark:hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBookmark(msg)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            msg.bookmarked
                              ? 'text-[#e1251b] font-medium'
                              : 'hover:text-ink-950 dark:hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3 h-3" fill={msg.bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                          {msg.bookmarked ? 'Saved' : 'Save'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-xl px-4 py-3 border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#1a1f2b] text-xs text-ink-500 dark:text-slate-400 animate-pulse">
                Drafting a clear explanation...
              </div>
            </div>
          )}

          {error && (
            <ErrorBanner
              message={error}
              onRetry={lastFailedMessage ? () => void sendMessage(lastFailedMessage) : undefined}
              fallbackHint="Try breaking your question into one specific concept, or explore saved modules in Subjects while retrying."
            />
          )}

          <div ref={endRef} />
        </div>

        {/* Starter Prompts */}
        <div className="px-5 py-2.5 border-t border-surface-border dark:border-slate-800 bg-surface-canvas/50 dark:bg-[#0f131b] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-ink-500 dark:text-slate-400 mr-1">Try asking:</span>
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendMessage(prompt)}
              disabled={sending}
              className="text-left text-xs text-ink-700 dark:text-slate-300 hover:text-[#e1251b] dark:hover:text-[#ff6b63] underline underline-offset-4 decoration-slate-300 dark:decoration-slate-600 transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-surface-border dark:border-slate-800 flex items-end gap-3">
          <label htmlFor="tutor-question" className="sr-only">
            Ask a study question
          </label>
          <textarea
            id="tutor-question"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(draft);
              }
            }}
            placeholder="Ask a doubt, paste a concept to break down, or request an exam summary..."
            className="flex-1 resize-none px-3.5 py-2.5 rounded-lg border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm text-ink-950 dark:text-slate-100 placeholder:text-ink-500 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-ink-950/15 dark:focus:ring-slate-300/20"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#e1251b] hover:bg-[#c51d14] disabled:opacity-40 text-white text-sm font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
