import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/pipeline';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? 'border-[#047857]/35'
            : toast.type === 'error'
              ? 'border-[#B42318]/40'
              : toast.type === 'warning'
                ? 'border-[#9A6F1D]/45'
                : 'border-[#E2DDD4]';

        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#B42318] shrink-0" />
          ) : toast.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-[#9A6F1D] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#9A6F1D] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 bg-[#FFFFFF] border ${tone} rounded-[10px] px-3.5 py-2.5 text-sm`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-ui-sm leading-snug text-[#16181A]">{toast.message}</p>
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="mt-2 inline-flex items-center px-2.5 py-1 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-md transition-colors whitespace-nowrap"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Закрыть уведомление"
              className="text-[#52575C] hover:text-[#16181A] p-0.5 rounded focus-visible:outline-2 focus-visible:outline-[#181A1D]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
