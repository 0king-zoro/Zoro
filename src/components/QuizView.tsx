import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorBanner } from './ErrorBanner';
import type { DashboardData, LaunchContext, QuizQuestion, ViewId } from '../types/learning';

interface QuizViewProps {
  data: DashboardData;
  launchContext: LaunchContext | null;
  onDataChange: () => Promise<void>;
  onNavigate: (view: ViewId, context?: LaunchContext) => void;
  showToast: (message: string) => void;
}

type Stage = 'setup' | 'active' | 'results';

export function QuizView({
  data,
  launchContext,
  onDataChange,
  onNavigate,
  showToast,
}: QuizViewProps) {
  const [stage, setStage] = useState<Stage>('setup');
  const [subjectId, setSubjectId] = useState(launchContext?.subjectId || data.subjects[0]?.id || 'cs');
  const [topic, setTopic] = useState(launchContext?.topic || '');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [count, setCount] = useState(5);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedScore, setSavedScore] = useState<{
    correct: number;
    total: number;
    percent: number;
    weakTopics: string[];
    durationSeconds: number;
  } | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  const subjectName = (id: string) => data.subjects.find((s) => s.id === id)?.name || id;

  const selectedSubject = data.subjects.find((s) => s.id === subjectId);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const targetTopic = topic.trim() || selectedSubject?.modules[0]?.title || 'Core Fundamentals';
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateQuiz({
        subjectId,
        topic: targetTopic,
        difficulty,
        count,
      });
      if (!res.questions.length) {
        throw new Error('The quiz generator returned no questions. Try a broader topic.');
      }
      setTopic(targetTopic);
      setQuestions(res.questions);
      setCurrentIndex(0);
      setAnswers({});
      setSavedScore(null);
      startedAtRef.current = Date.now();
      setStage('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz questions.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    if (answers[currentIndex] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleFinish = async () => {
    const durationSeconds = Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000));
    let correct = 0;
    const missedSubtopics = new Set<string>();

    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        correct++;
      } else {
        missedSubtopics.add(q.subtopic || topic);
      }
    });

    const percent = Math.round((correct / questions.length) * 100);
    const weakTopics = Array.from(missedSubtopics).slice(0, 4);

    setSavedScore({
      correct,
      total: questions.length,
      percent,
      weakTopics,
      durationSeconds,
    });
    setStage('results');
    setSaving(true);
    try {
      await api.saveQuizAttempt({
        subjectId,
        topic,
        difficulty,
        totalQuestions: questions.length,
        correctAnswers: correct,
        durationSeconds,
        weakTopics,
        questions,
      });
      await onDataChange();
      showToast('Quiz result saved to your progress history.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save quiz score.');
    } finally {
      setSaving(false);
    }
  };

  if (stage === 'active' && questions[currentIndex]) {
    const q = questions[currentIndex];
    const picked = answers[currentIndex];
    const answered = picked !== undefined;
    const isCorrect = answered && picked === q.correctIndex;
    const isLast = currentIndex === questions.length - 1;
    const progressPct = Math.round(((currentIndex + (answered ? 1 : 0)) / questions.length) * 100);

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between text-xs text-ink-500 dark:text-slate-400">
          <span>
            {subjectName(subjectId)} <span aria-hidden="true">·</span> {topic} <span aria-hidden="true">·</span> {difficulty}
          </span>
          <span className="font-mono tabular-nums">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#e1251b] transition-[width] duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-ink-500 dark:text-slate-400">{q.subtopic}</p>
            <h2 className="text-xl font-semibold text-ink-950 dark:text-white leading-snug">
              {q.question}
            </h2>
          </div>

          <div className="space-y-2.5">
            {q.options.map((opt, idx) => {
              const chosen = picked === idx;
              const rightOption = idx === q.correctIndex;
              let classes =
                'border-surface-border dark:border-slate-700 bg-surface-canvas/50 dark:bg-[#0f131b] hover:border-ink-950/40 dark:hover:border-slate-500 text-ink-950 dark:text-slate-100';
              if (answered && rightOption) {
                classes =
                  'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 text-ink-950 dark:text-emerald-100';
              } else if (answered && chosen && !rightOption) {
                classes =
                  'border-[#e1251b] bg-red-50/70 dark:bg-red-950/30 text-ink-950 dark:text-red-100';
              }

              return (
                <button
                  key={`${q.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:cursor-default ${classes}`}
                >
                  <div className="flex items-start gap-3 text-sm leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-ink-500 dark:text-slate-400 pt-0.5 shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span>{opt}</span>
                  </div>
                  {answered && rightOption && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {answered && chosen && !rightOption && (
                    <XCircle className="w-4 h-4 text-[#e1251b] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="rounded-lg border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#1a1f2b] p-4 space-y-1 text-sm">
              <p className={`font-semibold text-xs ${isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#e1251b]'}`}>
                {isCorrect ? 'Correct' : 'Needs review'}
              </p>
              <p className="text-ink-700 dark:text-slate-300 leading-relaxed">{q.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-surface-border dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="text-xs font-medium text-ink-500 hover:text-ink-950 dark:hover:text-white cursor-pointer"
            >
              Exit quiz
            </button>
            <button
              type="button"
              disabled={!answered}
              onClick={() => (isLast ? void handleFinish() : setCurrentIndex((i) => i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-ink-950 dark:bg-slate-100 disabled:opacity-40 text-white dark:text-ink-950 text-xs font-semibold cursor-pointer"
            >
              {isLast ? 'See results' : 'Next question'}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (stage === 'results' && savedScore) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs text-ink-500 dark:text-slate-400">
              {subjectName(subjectId)} <span aria-hidden="true">·</span> {topic} <span aria-hidden="true">·</span> {difficulty}
            </p>
            <h1 className="text-2xl font-bold text-ink-950 dark:text-white">
              You scored {savedScore.percent}% ({savedScore.correct} of {savedScore.total})
            </h1>
            <p className="text-sm text-ink-500 dark:text-slate-400 tabular-nums">
              Completed in {savedScore.durationSeconds} seconds {saving ? '· Saving attempt...' : '· Saved to Progress ledger'}
            </p>
          </div>

          {savedScore.weakTopics.length > 0 && (
            <div className="rounded-lg border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#1a1f2b] p-4 space-y-3">
              <h2 className="text-sm font-semibold text-ink-950 dark:text-white">
                Topics worth reviewing next
              </h2>
              <div className="flex flex-wrap gap-3">
                {savedScore.weakTopics.map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => onNavigate('explainer', { subjectId, topic: wt })}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e1251b] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Explain {wt}
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-surface-border dark:border-slate-800">
            <button
              type="button"
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#e1251b] hover:bg-[#c51d14] text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              New quiz on same topic
            </button>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="px-4 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Choose different topic
            </button>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-ink-700 dark:text-slate-300 underline underline-offset-4 ml-1 cursor-pointer"
            >
              View Progress dashboard
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-ink-950 dark:text-white">
            Quiz &amp; practice question generator
          </h1>
          <p className="text-sm text-ink-500 dark:text-slate-400">
            Generate targeted multiple-choice questions with instant explanations. Weak subtopics automatically inform your Personalized Recommendations.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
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

          <label className="md:col-span-4 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Topic</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={selectedSubject?.modules[0]?.title || 'e.g., Sorting Algorithms'}
              className="w-full px-3.5 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none focus:ring-2 focus:ring-ink-950/15"
            />
          </label>

          <label className="md:col-span-2 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Difficulty</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              className="w-full px-3 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </label>

          <label className="md:col-span-1 block space-y-1.5">
            <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Items</span>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-2.5 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm tabular-nums focus:outline-none"
            >
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={8}>8</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={generating}
            className="md:col-span-2 px-4 py-2.5 rounded-md bg-[#e1251b] hover:bg-[#c51d14] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            {generating ? 'Building...' : 'Start quiz'}
          </button>
        </form>

        {selectedSubject && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="text-ink-500 dark:text-slate-400">Module topics:</span>
            {selectedSubject.modules.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTopic(m.title)}
                className="text-ink-700 dark:text-slate-300 hover:text-[#e1251b] underline underline-offset-4 decoration-slate-300 dark:decoration-slate-600 cursor-pointer"
              >
                {m.title}
              </button>
            ))}
          </div>
        )}

        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => void handleGenerate()}
            fallbackHint="Try selecting a specific module topic above or reducing the question count to 3."
          />
        )}
      </section>

      {/* Recent Quiz Attempts */}
      <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
        <h2 className="text-base font-semibold text-ink-950 dark:text-white pb-4 border-b border-surface-border dark:border-slate-800">
          Recent quiz history
        </h2>

        {data.quizzes.length === 0 ? (
          <p className="py-10 text-sm text-center text-ink-500 dark:text-slate-400">
            No completed quizzes yet. Generate your first quiz above to start tracking mastery.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-500 dark:text-slate-400 border-b border-surface-border dark:border-slate-800">
                  <th className="py-2.5 pr-4 font-medium">Topic</th>
                  <th className="py-2.5 px-4 font-medium">Subject</th>
                  <th className="py-2.5 px-4 font-medium">Difficulty</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-slate-800">
                {data.quizzes.slice(0, 8).map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium text-ink-950 dark:text-slate-100">{q.topic}</td>
                    <td className="py-3 px-4 text-ink-500 dark:text-slate-400">{subjectName(q.subjectId)}</td>
                    <td className="py-3 px-4 text-ink-500 dark:text-slate-400">{q.difficulty}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-ink-950 dark:text-slate-100">
                      {q.scorePercent}% ({q.correctAnswers}/{q.totalQuestions})
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-xs tabular-nums text-ink-500 dark:text-slate-400">
                      {q.createdAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
