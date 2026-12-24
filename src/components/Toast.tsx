import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const isError = toast.kind === 'error';
  const isInfo = toast.kind === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center md:bottom-6"
    >
      <div
        className={`animate-panel-in flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
          isError
            ? 'border-red-200 bg-red-50 text-red-900'
            : isInfo
              ? 'border-slate-200 bg-slate-900 text-white'
              : 'border-emerald-800 bg-emerald-800 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        ) : isInfo ? (
          <Info className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" aria-hidden="true" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
