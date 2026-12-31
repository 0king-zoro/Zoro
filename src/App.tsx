import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { api } from './lib/api';
import type { DashboardData, LaunchContext, ViewId } from './types/learning';
import { OverviewView } from './components/OverviewView';
import { TutorView } from './components/TutorView';
import { ExplainerView } from './components/ExplainerView';
import { QuizView } from './components/QuizView';
import { SubjectsView } from './components/SubjectsView';
import { ProgressView } from './components/ProgressView';
import { CapstoneDocsView } from './components/CapstoneDocsView';
import { ErrorBanner } from './components/ErrorBanner';

interface NavItem {
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tutor', label: 'AI Tutor', icon: MessageSquare },
  { id: 'explainer', label: 'Concept Explainer', icon: Lightbulb },
  { id: 'quiz', label: 'Quiz Studio', icon: GraduationCap },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'docs', label: 'Capstone Docs', icon: FileText },
];

const VIEW_TITLES: Record<ViewId, string> = {
  overview: 'Overview',
  tutor: 'AI Study Tutor',
  explainer: 'Concept Explainer',
  quiz: 'Quiz Studio',
  subjects: 'Subjects',
  progress: 'Progress Analytics',
  docs: 'Capstone Documentation',
};

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [launchContext, setLaunchContext] = useState<LaunchContext | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('leap-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('leap-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await api.getDashboard();
      setData(result);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to the learning server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const navigate = useCallback((view: ViewId, context?: LaunchContext) => {
    setLaunchContext(context ?? null);
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePrimaryTopAction = () => {
    if (activeView === 'docs') {
      window.print();
      return;
    }
    if (activeView === 'quiz') {
      navigate('progress');
      return;
    }
    navigate('tutor');
  };

  const topActionLabel =
    activeView === 'docs'
      ? 'Print PDF Report'
      : activeView === 'quiz'
        ? 'View Progress'
        : 'Ask AI Tutor';

  return (
    <div className="min-h-screen bg-surface-canvas dark:bg-[#0d1016] text-ink-950 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-surface-border dark:border-slate-800">
          <span
            className="w-6 h-6 rounded-[4px] bg-[#e1251b] flex items-center justify-center text-white font-display font-bold text-xs shrink-0"
            aria-hidden="true"
          >
            L
          </span>
          <span className="font-display font-bold tracking-tight text-[15px] whitespace-nowrap">
            LEAP Scholar
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-ink-950 text-white dark:bg-slate-100 dark:text-ink-950'
                    : 'text-ink-500 dark:text-slate-400 hover:text-ink-950 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#e1251b]' : ''}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-surface-border dark:border-slate-800 space-y-3">
          {data?.profile && (
            <div className="text-xs space-y-0.5 px-1">
              <p className="font-medium text-ink-950 dark:text-slate-100 truncate">{data.profile.name}</p>
              <p className="text-ink-500 dark:text-slate-400 truncate">{data.profile.gradeLevel}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <span>{darkMode ? 'Light appearance' : 'Dark appearance'}</span>
            {darkMode ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-[#131720] h-full flex flex-col border-r border-surface-border dark:border-slate-800">
            <div className="px-5 h-16 flex items-center justify-between border-b border-surface-border dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-[4px] bg-[#e1251b] flex items-center justify-center text-white font-display font-bold text-xs">
                  L
                </span>
                <span className="font-display font-bold tracking-tight text-[15px]">LEAP Scholar</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-md text-ink-500 hover:text-ink-950 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-ink-950 text-white dark:bg-slate-100 dark:text-ink-950'
                        : 'text-ink-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#e1251b]' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-surface-border dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium text-ink-700 dark:text-slate-300 cursor-pointer"
              >
                <span>{darkMode ? 'Light appearance' : 'Dark appearance'}</span>
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: clean single-row breadcrumb + 1 primary action */}
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-surface-border dark:border-slate-800 bg-white/95 dark:bg-[#131720]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 rounded-md text-ink-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-ink-500 dark:text-slate-400 whitespace-nowrap">
                LEAP Scholar
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-ink-950 dark:text-slate-100 truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryTopAction}
            className="px-4 py-2 rounded-md bg-[#e1251b] hover:bg-[#c51d14] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {topActionLabel}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {loading ? (
            <div className="space-y-6 animate-pulse" aria-label="Loading workspace">
              <div className="h-56 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
                ))}
              </div>
              <div className="h-72 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
            </div>
          ) : loadError || !data ? (
            <div className="max-w-xl mx-auto py-12">
              <ErrorBanner
                message={loadError || 'Unable to load your learning dashboard.'}
                onRetry={() => void fetchDashboard()}
                fallbackHint="Check that the local server is running and SQLite storage is writable."
              />
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  data={data}
                  onNavigate={navigate}
                  onRefresh={fetchDashboard}
                  showToast={showToast}
                />
              )}
              {activeView === 'tutor' && (
                <TutorView
                  data={data}
                  launchContext={launchContext}
                  onDataChange={fetchDashboard}
                  showToast={showToast}
                />
              )}
              {activeView === 'explainer' && (
                <ExplainerView
                  data={data}
                  launchContext={launchContext}
                  onDataChange={fetchDashboard}
                  onNavigate={navigate}
                  showToast={showToast}
                />
              )}
              {activeView === 'quiz' && (
                <QuizView
                  data={data}
                  launchContext={launchContext}
                  onDataChange={fetchDashboard}
                  onNavigate={navigate}
                  showToast={showToast}
                />
              )}
              {activeView === 'subjects' && (
                <SubjectsView
                  data={data}
                  onDataChange={fetchDashboard}
                  onNavigate={navigate}
                  showToast={showToast}
                />
              )}
              {activeView === 'progress' && (
                <ProgressView
                  data={data}
                  onDataChange={fetchDashboard}
                  showToast={showToast}
                />
              )}
              {activeView === 'docs' && <CapstoneDocsView data={data} showToast={showToast} />}
            </>
          )}
        </main>

        <footer className="no-print border-t border-surface-border dark:border-slate-800 mt-auto">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-500 dark:text-slate-400">
            <p>LEAP Scholar · Lenovo LEAP Internship Capstone · UN SDG 4: Quality Education</p>
            <button
              type="button"
              onClick={() => navigate('docs')}
              className="text-left sm:text-right hover:text-ink-950 dark:hover:text-slate-100 underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Capstone Documentation &amp; PDF Export
            </button>
          </div>
        </footer>
      </div>

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md bg-ink-950 dark:bg-slate-100 text-white dark:text-ink-950 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
