import { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, X } from 'lucide-react';
import { api } from '../lib/api';
import { HERO_IMAGE_URL } from './SubjectArtwork';
import { ErrorBanner } from './ErrorBanner';
import type { DashboardData, LaunchContext, ViewId } from '../types/learning';

interface OverviewViewProps {
  data: DashboardData;
  onNavigate: (view: ViewId, context?: LaunchContext) => void;
  onRefresh: () => Promise<void>;
  showToast: (message: string) => void;
}

export function OverviewView({ data, onNavigate, onRefresh, showToast }: OverviewViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [refreshingRecs, setRefreshingRecs] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(data.profile.name);
  const [profileLevel, setProfileLevel] = useState(data.profile.gradeLevel);
  const [profileGoal, setProfileGoal] = useState(String(data.profile.dailyGoalMinutes));
  const [savingProfile, setSavingProfile] = useState(false);

  const subjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of data.subjects) map.set(s.id, s.name);
    return map;
  }, [data.subjects]);

  const metrics = useMemo(() => {
    const allModules = data.subjects.flatMap((s) => s.modules);
    const completedModules = allModules.filter((m) => m.completed).length;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const cutoff = sevenDaysAgo.toISOString().slice(0, 10);
    const weeklyMinutes = data.sessions
      .filter((s) => s.sessionDate >= cutoff)
      .reduce((acc, s) => acc + s.minutes, 0);

    const avgScore = data.quizzes.length
      ? Math.round(data.quizzes.reduce((acc, q) => acc + q.scorePercent, 0) / data.quizzes.length)
      : 0;

    const distinctDates = new Set(data.sessions.map((s) => s.sessionDate));
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 30; i++) {
      const iso = cursor.toISOString().slice(0, 10);
      if (distinctDates.has(iso)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      completedModules,
      totalModules: allModules.length,
      weeklyMinutes,
      avgScore,
      streak,
      quizCount: data.quizzes.length,
    };
  }, [data]);

  const handleRefreshRecommendations = async () => {
    setRefreshingRecs(true);
    setRecError(null);
    try {
      await api.refreshRecommendations();
      await onRefresh();
      showToast('Study recommendations updated from your progress.');
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Unable to refresh study recommendations.');
    } finally {
      setRefreshingRecs(false);
    }
  };

  const handleDismissRecommendation = async (id: number) => {
    try {
      await api.dismissRecommendation(id);
      await onRefresh();
      showToast('Recommendation dismissed.');
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Unable to dismiss item.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({
        name: profileName.trim(),
        program: data.profile.program,
        gradeLevel: profileLevel.trim(),
        dailyGoalMinutes: Number(profileGoal) || 60,
        focusSubjects: data.profile.focusSubjects,
      });
      await onRefresh();
      setEditingProfile(false);
      showToast('Student profile saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const firstName = data.profile.name.split(' ')[0] || 'Student';

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-ink-500 dark:text-slate-400">
              {data.profile.program} <span aria-hidden="true">·</span> UN SDG 4: Quality Education
            </p>
            <h1 className="text-3xl sm:text-[2.35rem] leading-[1.14] font-bold tracking-tight text-ink-950 dark:text-white max-w-xl">
              Welcome back, {firstName}. Focus on what moves you forward today.
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-ink-500 dark:text-slate-400 max-w-xl">
              Ask questions with instant step-by-step explanations, turn difficult chapters into simple analogies, generate practice quizzes, and keep every study milestone synced in your local SQLite workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="px-5 py-2.5 rounded-md bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Start AI Tutor Session
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="px-5 py-2.5 rounded-md border border-surface-border dark:border-slate-700 bg-white dark:bg-transparent text-ink-950 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Generate Practice Quiz
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileName(data.profile.name);
                setProfileLevel(data.profile.gradeLevel);
                setProfileGoal(String(data.profile.dailyGoalMinutes));
                setEditingProfile((v) => !v);
              }}
              className="text-xs font-medium text-ink-500 dark:text-slate-400 hover:text-ink-950 dark:hover:text-slate-100 underline underline-offset-4 ml-1 cursor-pointer whitespace-nowrap"
            >
              Edit study profile
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-surface-border dark:border-slate-800 bg-[#e9ecef] dark:bg-[#1a1f2b] min-h-[240px]">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Minimalist modern laptop study desk with grid notebook and natural window light"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
              <div className="w-10 h-10 rounded-md bg-[#e1251b] text-white font-display font-bold flex items-center justify-center text-lg mb-3">
                L
              </div>
              <p className="font-display font-semibold text-ink-950 dark:text-slate-100">LEAP Scholar Workspace</p>
              <p className="text-xs text-ink-500 dark:text-slate-400 mt-1">Personalized learning for every student</p>
            </div>
          )}
        </div>
      </section>

      {/* Inline Profile Editor */}
      {editingProfile && (
        <section className="rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Student name</span>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none focus:ring-2 focus:ring-ink-950/20 dark:focus:ring-slate-200/30"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Academic level</span>
              <input
                type="text"
                value={profileLevel}
                onChange={(e) => setProfileLevel(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm focus:outline-none focus:ring-2 focus:ring-ink-950/20 dark:focus:ring-slate-200/30"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-500 dark:text-slate-400">Daily goal (minutes)</span>
              <input
                type="number"
                min={15}
                max={360}
                value={profileGoal}
                onChange={(e) => setProfileGoal(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-ink-950/20 dark:focus:ring-slate-200/30"
              />
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 rounded-md bg-[#e1251b] hover:bg-[#c51d14] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-surface-border dark:border-slate-800 rounded-xl bg-white dark:bg-[#131720] divide-y lg:divide-y-0 lg:divide-x divide-surface-border dark:divide-slate-800">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-ink-500 dark:text-slate-400">Modules completed</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-ink-950 dark:text-white">
            {metrics.completedModules}
            <span className="text-base font-normal text-ink-500 dark:text-slate-400">/{metrics.totalModules}</span>
          </p>
          <p className="mt-1 text-xs text-ink-500 dark:text-slate-400">Across {data.subjects.length} subjects</p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-ink-500 dark:text-slate-400">Study time (7 days)</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-ink-950 dark:text-white">
            {metrics.weeklyMinutes}
            <span className="text-base font-normal text-ink-500 dark:text-slate-400"> min</span>
          </p>
          <p className="mt-1 text-xs text-ink-500 dark:text-slate-400 tabular-nums">
            Goal: {data.profile.dailyGoalMinutes} min/day
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-ink-500 dark:text-slate-400">Average quiz score</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-ink-950 dark:text-white">
            {metrics.avgScore}
            <span className="text-base font-normal text-ink-500 dark:text-slate-400">%</span>
          </p>
          <p className="mt-1 text-xs text-ink-500 dark:text-slate-400 tabular-nums">
            {metrics.quizCount} completed {metrics.quizCount === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-ink-500 dark:text-slate-400">Active study streak</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-ink-950 dark:text-white">
            {metrics.streak}
            <span className="text-base font-normal text-ink-500 dark:text-slate-400"> {metrics.streak === 1 ? 'day' : 'days'}</span>
          </p>
          <p className="mt-1 text-xs text-ink-500 dark:text-slate-400">Tracked automatically</p>
        </div>
      </section>

      {/* Personalized Recommendations + Subject Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-surface-border dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-ink-950 dark:text-white">
                Personalized recommendations
              </h2>
              <p className="text-xs text-ink-500 dark:text-slate-400 mt-0.5">
                Next study actions tailored to your recent quiz results and incomplete modules.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshRecommendations}
              disabled={refreshingRecs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-950 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingRecs ? 'animate-spin' : ''}`} aria-hidden="true" />
              {refreshingRecs ? 'Updating...' : 'Refresh Plan'}
            </button>
          </div>

          {recError && (
            <div className="mt-4">
              <ErrorBanner
                message={recError}
                onRetry={handleRefreshRecommendations}
                fallbackHint="You can continue working through your existing recommended modules below."
              />
            </div>
          )}

          {data.recommendations.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-ink-500 dark:text-slate-400">
                All current recommendations are cleared. Generate a fresh study plan anytime.
              </p>
              <button
                type="button"
                onClick={handleRefreshRecommendations}
                disabled={refreshingRecs}
                className="px-4 py-2 rounded-md bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-xs font-medium cursor-pointer"
              >
                Generate recommendations
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-surface-border dark:divide-slate-800">
              {data.recommendations.map((rec) => {
                const targetView: ViewId =
                  rec.actionType === 'quiz' ? 'quiz' : rec.actionType === 'tutor' ? 'tutor' : 'explainer';
                const actionLabel =
                  rec.actionType === 'quiz'
                    ? 'Take quiz'
                    : rec.actionType === 'tutor'
                      ? 'Ask tutor'
                      : 'Open explainer';
                const priorityText =
                  rec.priority === 'High'
                    ? 'text-[#e1251b]'
                    : rec.priority === 'Medium'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-ink-500 dark:text-slate-400';

                return (
                  <li key={rec.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs text-ink-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className={`font-semibold ${priorityText}`}>{rec.priority} priority</span>
                        <span aria-hidden="true">·</span>
                        <span>{subjectMap.get(rec.subjectId) || rec.subjectId}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{rec.estimatedMinutes} min</span>
                      </p>
                      <h3 className="text-sm font-semibold text-ink-950 dark:text-white">{rec.title}</h3>
                      <p className="text-xs leading-relaxed text-ink-500 dark:text-slate-400">{rec.reason}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(targetView, { subjectId: rec.subjectId, topic: rec.topic })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-950 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {actionLabel}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissRecommendation(rec.id)}
                        aria-label={`Dismiss ${rec.title}`}
                        className="p-1.5 rounded-md text-ink-500 hover:text-ink-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Subject Progress Snapshot */}
        <section className="lg:col-span-5 rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6">
          <div className="flex items-center justify-between pb-5 border-b border-surface-border dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-ink-950 dark:text-white">Subject mastery</h2>
              <p className="text-xs text-ink-500 dark:text-slate-400 mt-0.5">Module completion by course</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="text-xs font-medium text-ink-700 dark:text-slate-300 hover:text-ink-950 dark:hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              View all
            </button>
          </div>

          <ul className="divide-y divide-surface-border dark:divide-slate-800">
            {data.subjects.map((subject) => {
              const done = subject.modules.filter((m) => m.completed).length;
              const total = subject.modules.length || 1;
              const pct = Math.round((done / total) * 100);
              return (
                <li key={subject.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('subjects', { subjectId: subject.id })}
                    className="w-full text-left group cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-ink-950 dark:text-slate-100 group-hover:text-[#e1251b] transition-colors truncate">
                        {subject.name}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-500 dark:text-slate-400 shrink-0">
                        {done}/{total} · {pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-ink-950 dark:bg-slate-200 transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
