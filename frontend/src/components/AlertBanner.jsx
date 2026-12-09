import { AlertCircle, CheckCircle2 } from 'lucide-react';

export function AlertBanner({ type = 'error', message, onDismiss }) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2">
        {isError ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold underline hover:opacity-80"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
