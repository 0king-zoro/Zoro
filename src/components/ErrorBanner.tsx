import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  fallbackHint?: string;
}

export function ErrorBanner({ message, onRetry, fallbackHint }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-[#e1251b] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-sm">
          <p className="font-medium text-ink-950 dark:text-slate-100">{message}</p>
          {fallbackHint && (
            <p className="text-xs text-ink-500 dark:text-slate-400">
              Offline study note: {fallbackHint}
            </p>
          )}
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-ink-950 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
