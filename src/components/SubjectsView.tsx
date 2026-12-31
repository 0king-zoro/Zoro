import { useState } from 'react';
import { Check, Circle } from 'lucide-react';
import { api } from '../lib/api';
import { SubjectArtwork } from './SubjectArtwork';
import type { DashboardData, LaunchContext, ViewId } from '../types/learning';

interface SubjectsViewProps {
  data: DashboardData;
  onDataChange: () => Promise<void>;
  onNavigate: (view: ViewId, context?: LaunchContext) => void;
  showToast: (message: string) => void;
}

export function SubjectsView({ data, onDataChange, onNavigate, showToast }: SubjectsViewProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleToggle = async (moduleId: string, title: string) => {
    setTogglingId(moduleId);
    try {
      const res = await api.toggleModule(moduleId);
      await onDataChange();
      showToast(res.completed ? `Completed "${title}".` : `Marked "${title}" incomplete.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update module.');
    } finally {
      setTogglingId(null);
    }
  };

  const visibleSubjects =
    selectedSubjectId === 'all'
      ? data.subjects
      : data.subjects.filter((s) => s.id === selectedSubjectId);

  return (
    <div className="space-y-6">
      {/* Header + Segmented Subject Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-ink-950 dark:text-white">
            Subject-wise learning tracks
          </h1>
          <p className="text-sm text-ink-500 dark:text-slate-400">
            Track module completion across six core disciplines and launch targeted AI tutoring, explanations, or quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setSelectedSubjectId('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedSubjectId === 'all'
                ? 'bg-white dark:bg-[#131720] text-ink-950 dark:text-white shadow-sm'
                : 'text-ink-500 dark:text-slate-400 hover:text-ink-950 dark:hover:text-white'
            }`}
          >
            All subjects
          </button>
          {data.subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSubjectId(s.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedSubjectId === s.id
                  ? 'bg-white dark:bg-[#131720] text-ink-950 dark:text-white shadow-sm'
                  : 'text-ink-500 dark:text-slate-400 hover:text-ink-950 dark:hover:text-white'
              }`}
            >
              {s.code}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Cards Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {visibleSubjects.map((subject) => {
          const done = subject.modules.filter((m) => m.completed).length;
          const total = subject.modules.length || 1;
          const pct = Math.round((done / total) * 100);

          return (
            <article
              key={subject.id}
              className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] overflow-hidden flex flex-col"
            >
              <div className="h-44 overflow-hidden border-b border-surface-border dark:border-slate-800">
                <SubjectArtwork coverKey={subject.coverKey} alt={subject.name} className="w-full h-full" />
              </div>

              <div className="p-6 flex-1 flex flex-col gap-5">
                <div className="space-y-1.5">
                  <p className="text-xs text-ink-500 dark:text-slate-400 tabular-nums">
                    {subject.code} <span aria-hidden="true">·</span> {subject.difficulty} <span aria-hidden="true">·</span> {subject.estimatedHours} hrs total
                  </p>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold text-ink-950 dark:text-white">{subject.name}</h2>
                    <span className="font-mono text-xs tabular-nums text-ink-500 dark:text-slate-400 shrink-0">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                    {subject.description}
                  </p>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#e1251b] transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <ul className="divide-y divide-surface-border dark:divide-slate-800 flex-1">
                  {subject.modules.map((mod) => (
                    <li key={mod.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          disabled={togglingId === mod.id}
                          onClick={() => void handleToggle(mod.id, mod.title)}
                          aria-label={mod.completed ? `Mark ${mod.title} incomplete` : `Mark ${mod.title} complete`}
                          className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            mod.completed
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-300 dark:text-slate-600 hover:text-ink-950 dark:hover:text-slate-200'
                          }`}
                        >
                          {mod.completed ? <Check className="w-3 h-3" strokeWidth={3} /> : <Circle className="w-4 h-4" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              mod.completed
                                ? 'line-through text-ink-500 dark:text-slate-400'
                                : 'text-ink-950 dark:text-slate-100'
                            }`}
                          >
                            {mod.title}
                          </p>
                          <p className="text-[11px] text-ink-500 dark:text-slate-400 mt-0.5">
                            {mod.keyConcepts} <span aria-hidden="true">·</span>{' '}
                            <span className="tabular-nums">{mod.durationMinutes} min</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px] font-medium shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onNavigate('explainer', { subjectId: subject.id, topic: mod.title })}
                          className="text-ink-700 dark:text-slate-300 hover:text-[#e1251b] cursor-pointer"
                        >
                          Explain
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('quiz', { subjectId: subject.id, topic: mod.title })}
                          className="text-ink-700 dark:text-slate-300 hover:text-[#e1251b] cursor-pointer"
                        >
                          Quiz
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('tutor', { subjectId: subject.id, topic: mod.title })}
                          className="text-ink-700 dark:text-slate-300 hover:text-[#e1251b] cursor-pointer"
                        >
                          Tutor
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
