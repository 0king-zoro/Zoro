import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Plus } from 'lucide-react';
import { api } from '../lib/api';
import type { DashboardData } from '../types/learning';

interface ProgressViewProps {
  data: DashboardData;
  onDataChange: () => Promise<void>;
  showToast: (message: string) => void;
}

export function ProgressView({ data, onDataChange, showToast }: ProgressViewProps) {
  const [filterSubject, setFilterSubject] = useState('all');
  const [search, setSearch] = useState('');
  const [showLogger, setShowLogger] = useState(false);

  const [logSubjectId, setLogSubjectId] = useState(data.subjects[0]?.id || 'cs');
  const [logTopic, setLogTopic] = useState('');
  const [logMinutes, setLogMinutes] = useState('30');
  const [logActivity, setLogActivity] = useState('Self-Study');
  const [logging, setLogging] = useState(false);

  const subjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of data.subjects) map.set(s.id, s.name);
    return map;
  }, [data.subjects]);

  const weeklyChartData = useMemo(() => {
    const days: Array<{ date: string; label: string; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const minutes = data.sessions
        .filter((s) => s.sessionDate === iso)
        .reduce((acc, s) => acc + s.minutes, 0);
      days.push({ date: iso, label, minutes });
    }
    return days;
  }, [data.sessions]);

  const scoreTrendData = useMemo(() => {
    return [...data.quizzes]
      .reverse()
      .map((q, index) => ({
        name: `#${index + 1}`,
        topic: q.topic,
        score: q.scorePercent,
        date: q.createdAt.slice(0, 10),
      }));
  }, [data.quizzes]);

  const totalMinutes = useMemo(
    () => data.sessions.reduce((acc, s) => acc + s.minutes, 0),
    [data.sessions]
  );

  const avgScore = useMemo(() => {
    if (!data.quizzes.length) return 0;
    return Math.round(data.quizzes.reduce((acc, q) => acc + q.scorePercent, 0) / data.quizzes.length);
  }, [data.quizzes]);

  const filteredQuizzes = useMemo(() => {
    return data.quizzes.filter((q) => {
      if (filterSubject !== 'all' && q.subjectId !== filterSubject) return false;
      if (search.trim()) {
        const needle = search.toLowerCase();
        const name = (subjectMap.get(q.subjectId) || '').toLowerCase();
        return q.topic.toLowerCase().includes(needle) || name.includes(needle);
      }
      return true;
    });
  }, [data.quizzes, filterSubject, search, subjectMap]);

  const handleLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTopic.trim()) return;
    setLogging(true);
    try {
      await api.logStudySession({
        subjectId: logSubjectId,
        activityType: logActivity,
        topic: logTopic.trim(),
        minutes: Number(logMinutes) || 30,
        sessionDate: new Date().toISOString().slice(0, 10),
      });
      setLogTopic('');
      setShowLogger(false);
      await onDataChange();
      showToast('Study session logged to SQLite.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to log session.');
    } finally {
      setLogging(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Date', 'Subject', 'Topic', 'Difficulty', 'Correct', 'Total', 'Score %'];
    const rows = data.quizzes.map((q) => [
      q.createdAt.slice(0, 10),
      `"${(subjectMap.get(q.subjectId) || q.subjectId).replace(/"/g, '""')}"`,
      `"${q.topic.replace(/"/g, '""')}"`,
      q.difficulty,
      q.correctAnswers,
      q.totalQuestions,
      q.scorePercent,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leap-scholar-quiz-progress.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported quiz ledger as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink-950 dark:text-white">
            Progress tracking dashboard
          </h1>
          <p className="text-sm text-ink-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {totalMinutes} total study minutes logged <span aria-hidden="true">·</span> {avgScore}% average quiz score
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLogger((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log study session
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={data.quizzes.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Inline Study Session Logger */}
      {showLogger && (
        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-5">
          <form onSubmit={handleLogSession} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-3 block space-y-1">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Subject</span>
              <select
                value={logSubjectId}
                onChange={(e) => setLogSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm"
              >
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="md:col-span-4 block space-y-1">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Topic studied</span>
              <input
                type="text"
                required
                value={logTopic}
                onChange={(e) => setLogTopic(e.target.value)}
                placeholder="e.g., Practice problems on Trees"
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm"
              />
            </label>
            <label className="md:col-span-2 block space-y-1">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Type</span>
              <select
                value={logActivity}
                onChange={(e) => setLogActivity(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm"
              >
                <option value="Self-Study">Self-Study</option>
                <option value="Reading">Reading</option>
                <option value="Practice">Practice</option>
                <option value="Revision">Revision</option>
              </select>
            </label>
            <label className="md:col-span-1 block space-y-1">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Min</span>
              <input
                type="number"
                min={5}
                max={300}
                value={logMinutes}
                onChange={(e) => setLogMinutes(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm tabular-nums"
              />
            </label>
            <button
              type="submit"
              disabled={logging}
              className="md:col-span-2 px-4 py-2 rounded-md bg-[#e1251b] hover:bg-[#c51d14] text-white text-xs font-semibold cursor-pointer"
            >
              {logging ? 'Saving...' : 'Save session'}
            </button>
          </form>
        </section>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink-950 dark:text-white">
              Weekly study minutes
            </h2>
            <p className="text-xs text-ink-500 dark:text-slate-400">
              Daily logged study activity over the past 7 days
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7ec" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#667085' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e4e7ec',
                    fontSize: '12px',
                    backgroundColor: '#ffffff',
                    color: '#111318',
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill="#e1251b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink-950 dark:text-white">
              Quiz score trajectory
            </h2>
            <p className="text-xs text-ink-500 dark:text-slate-400">
              Percentage accuracy across completed practice quizzes
            </p>
          </div>
          <div className="h-60">
            {scoreTrendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-ink-500 dark:text-slate-400">
                Complete a quiz in Quiz Studio to see your trend line.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreTrendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7ec" opacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#667085' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e4e7ec',
                      fontSize: '12px',
                      backgroundColor: '#ffffff',
                      color: '#111318',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score (%)"
                    stroke="#111318"
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: '#e1251b', strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Quiz Ledger Table */}
      <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-950 dark:text-white">
            Quiz attempt ledger
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic..."
              className="px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-xs focus:outline-none"
            />
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-xs focus:outline-none"
            >
              <option value="all">All subjects</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-500 dark:text-slate-400 border-b border-surface-border dark:border-slate-800">
                <th className="py-2.5 pr-4 font-medium">Topic</th>
                <th className="py-2.5 px-4 font-medium">Subject</th>
                <th className="py-2.5 px-4 font-medium">Difficulty</th>
                <th className="py-2.5 px-4 font-medium">Review focus</th>
                <th className="py-2.5 px-4 font-medium text-right">Score</th>
                <th className="py-2.5 pl-4 font-medium text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border dark:divide-slate-800">
              {filteredQuizzes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-ink-500 dark:text-slate-400">
                    No matching quiz attempts found.
                  </td>
                </tr>
              ) : (
                filteredQuizzes.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium text-ink-950 dark:text-slate-100">{q.topic}</td>
                    <td className="py-3 px-4 text-ink-500 dark:text-slate-400">{subjectMap.get(q.subjectId) || q.subjectId}</td>
                    <td className="py-3 px-4 text-ink-500 dark:text-slate-400">{q.difficulty}</td>
                    <td className="py-3 px-4 text-xs text-ink-500 dark:text-slate-400">
                      {q.weakTopics.length ? q.weakTopics.join(', ') : 'None flagged'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-ink-950 dark:text-slate-100">
                      {q.scorePercent}%
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-xs tabular-nums text-ink-500 dark:text-slate-400">
                      {q.createdAt.slice(0, 10)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
