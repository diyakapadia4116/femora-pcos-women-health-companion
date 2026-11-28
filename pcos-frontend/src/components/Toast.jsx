import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

function ToastCard({ message, isError, onClose }) {
  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border animate-slideUp ${
        isError
          ? 'bg-rose-950 text-white border-rose-800'
          : 'bg-slate-900 text-white border-slate-800'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
      )}
      <span className="text-sm font-medium flex-1 min-w-0 break-words">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function Toast({ message, type = 'success', onClose, onPauseChange }) {
  const isError = type === 'error';

  return (
    <div
      data-toast-region="true"
      onMouseEnter={() => onPauseChange?.(true)}
      onMouseLeave={() => onPauseChange?.(false)}
      onFocusCapture={() => onPauseChange?.(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onPauseChange?.(false);
        }
      }}
      className="fixed z-[70] inset-x-3 sm:inset-x-auto sm:right-6 sm:max-w-md bottom-[calc(var(--bottom-offset)+0.75rem)] sm:bottom-[calc(var(--bottom-offset)+1.5rem)] pb-safe pointer-events-none no-print"
    >
      <div role="status" aria-live="polite" aria-atomic="true">
        {message && !isError && <ToastCard message={message} isError={false} onClose={onClose} />}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true">
        {message && isError && <ToastCard message={message} isError onClose={onClose} />}
      </div>
    </div>
  );
}
