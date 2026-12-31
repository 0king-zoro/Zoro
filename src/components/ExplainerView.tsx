import { useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorBanner } from './ErrorBanner';
import type { DashboardData, LaunchContext, SavedExplanation, ViewId } from '../types/learning';

interface ExplainerViewProps {
  data: DashboardData;
  launchContext: LaunchContext | null;
  onDataChange: () => Promise<void>;
  onNavigate: (view: ViewId, context?: LaunchContext) => void;
  showToast: (message: string) => void;
}

const LEVELS = [
  'Beginner / Plain Language',
  'High School / Core Concepts',
  'Undergraduate / Exam Ready',
  'Visual Analogy First',
];

const SUGGESTED_TOPICS = [
  { subjectId: 'cs', topic: 'Dynamic Programming vs. Recursion' },
  { subjectId: 'data-ai', topic: 'Gradient Descent & Learning Rate' },
  { subjectId: 'math', topic: 'Bayes’ Theorem' },
  { subjectId: 'physics', topic: 'Refraction & Snell’s Law' },
  { subjectId: 'biology', topic: 'ATP Synthesis in Mitochondria' },
];

export function ExplainerView({
  data,
  launchContext,
  onDataChange,
  onNavigate,
  showToast,
}: ExplainerViewProps) {
  const [topic, setTopic] = useState(launchContext?.topic || '');
  const [subjectId, setSubjectId] = useState(launchContext?.subjectId || data.subjects[0]?.id || 'cs');
  const [level, setLevel] = useState(LEVELS[0]);
  const [active, setActive] = useState<SavedExplanation | null>(data.explanations[0] || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subjectName = (id: string) => data.subjects.find((s) => s.id === id)?.name || id;

  const generateExplanation = async (overrideTopic?: string, overrideSubject?: string) => {
    const cleanTopic = (overrideTopic ?? topic).trim();
    const targetSubject = overrideSubject ?? subjectId;
    if (!cleanTopic) return;

    setLoading(true);
    setError(null);
    try {
      const res = await api.explainConcept({ topic: cleanTopic, subjectId: targetSubject, level });
      setActive(res);
      setTopic(cleanTopic);
      setSubjectId(targetSubject);
      await onDataChange();
      showToast('Explanation generated and saved to your library.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate explanation.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteExplanation(id);
      if (active?.id === id) setActive(null);
      await onDataChange();
      showToast('Removed saved explanation.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete item.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Panel */}
      <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-ink-950 dark:text-white">
            Simplify any difficult concept
          </h1>
          <p className="text-sm text-ink-500 dark:text-slate-400 mt-1">
            Get a structured plain-language summary, everyday analogy, step-by-step mental model, common mistake alert, and self-check question.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void generateExplanation();
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <label className="md:col-span-5 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Concept or chapter topic</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Backpropagation, Eigenvalues, Osmosis..."
              required
              className="w-full px-3.5 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none focus:ring-2 focus:ring-ink-950/15 dark:focus:ring-slate-200/25"
            />
          </label>

          <label className="md:col-span-3 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Subject</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Depth</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l.split(' / ')[0]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="md:col-span-2 px-4 py-2.5 rounded-md bg-[#e1251b] hover:bg-[#c51d14] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? 'Explaining...' : 'Explain topic'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
          <span className="text-ink-500 dark:text-slate-400">Quick picks:</span>
          {SUGGESTED_TOPICS.map((item) => (
            <button
              key={item.topic}
              type="button"
              onClick={() => void generateExplanation(item.topic, item.subjectId)}
              disabled={loading}
              className="text-ink-700 dark:text-slate-300 hover:text-[#e1251b] underline underline-offset-4 decoration-slate-300 dark:decoration-slate-600 cursor-pointer disabled:opacity-50"
            >
              {item.topic}
            </button>
          ))}
        </div>

        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => void generateExplanation()}
            fallbackHint="Try writing a shorter topic name, or browse previously saved explanations on the right."
          />
        )}
      </section>

      {/* Output + History Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-6 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded mt-4" />
            </div>
          ) : !active ? (
            <div className="py-16 text-center space-y-2">
              <h2 className="text-base font-semibold text-ink-950 dark:text-white">
                Ready when you are
              </h2>
              <p className="text-sm text-ink-500 dark:text-slate-400 max-w-md mx-auto">
                Enter any concept above or select a quick pick to generate a step-by-step plain-language breakdown.
              </p>
            </div>
          ) : (
            <article className="space-y-7">
              <header className="pb-5 border-b border-surface-border dark:border-slate-800 space-y-2">
                <p className="text-xs text-ink-500 dark:text-slate-400">
                  {subjectName(active.subjectId)} <span aria-hidden="true">·</span> {active.level}
                </p>
                <h2 className="text-2xl font-bold text-ink-950 dark:text-white">{active.topic}</h2>
                <p className="text-[15px] leading-relaxed text-ink-700 dark:text-slate-300 pt-1">
                  {active.summary}
                </p>
              </header>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-ink-950 dark:text-white">Everyday analogy</h3>
                <p className="text-sm leading-relaxed text-ink-700 dark:text-slate-300 rounded-lg bg-surface-canvas dark:bg-[#1a1f2b] p-4 border border-surface-border dark:border-slate-700/80">
                  {active.analogy}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink-950 dark:text-white">Step-by-step mental model</h3>
                <ol className="space-y-2.5">
                  {active.steps.map((step, index) => (
                    <li
                      key={`${index}-${step.slice(0, 16)}`}
                      className="flex items-start gap-3 text-sm leading-relaxed text-ink-700 dark:text-slate-300"
                    >
                      <span className="font-mono text-xs font-semibold text-[#e1251b] tabular-nums pt-0.5 shrink-0">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-surface-border dark:border-slate-800">
                <div className="space-y-1.5 pt-3">
                  <h3 className="text-xs font-semibold text-ink-950 dark:text-white">Common mistake to avoid</h3>
                  <p className="text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                    {active.commonMistake}
                  </p>
                </div>
                <div className="space-y-1.5 pt-3">
                  <h3 className="text-xs font-semibold text-ink-950 dark:text-white">Quick self-check</h3>
                  <p className="text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                    {active.selfCheck}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-surface-border dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate('quiz', { subjectId: active.subjectId, topic: active.topic })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-xs font-medium cursor-pointer"
                >
                  Quiz me on this topic
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tutor', { subjectId: active.subjectId, topic: active.topic })}
                  className="px-4 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-950 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Ask a follow-up in AI Tutor
                </button>
              </div>
            </article>
          )}
        </section>

        {/* Saved Library */}
        <aside className="lg:col-span-4 rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-5">
          <h2 className="text-sm font-semibold text-ink-950 dark:text-white pb-3 border-b border-surface-border dark:border-slate-800">
            Saved library ({data.explanations.length})
          </h2>

          {data.explanations.length === 0 ? (
            <p className="py-8 text-xs text-ink-500 dark:text-slate-400 text-center">
              Generated explanations are automatically saved here in SQLite for exam revision.
            </p>
          ) : (
            <ul className="divide-y divide-surface-border dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {data.explanations.map((item) => {
                const isSelected = active?.id === item.id;
                return (
                  <li key={item.id} className="py-3 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActive(item)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <p
                        className={`text-sm font-medium truncate ${
                          isSelected
                            ? 'text-[#e1251b]'
                            : 'text-ink-950 dark:text-slate-100 group-hover:text-[#e1251b]'
                        }`}
                      >
                        {item.topic}
                      </p>
                      <p className="text-[11px] text-ink-500 dark:text-slate-400 mt-0.5 truncate">
                        {subjectName(item.subjectId)} · {item.level.split(' / ')[0]}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      aria-label={`Delete ${item.topic}`}
                      className="p-1 text-ink-500 hover:text-[#e1251b] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
