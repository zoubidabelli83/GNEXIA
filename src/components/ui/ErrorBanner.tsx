import type { ReactNode } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
  action?: ReactNode;
}

export function ErrorBanner({ message, onDismiss, action }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
    >
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="leading-relaxed">{message}</p>
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-[#991B1B] hover:text-[#7F1D1D] p-1 rounded cursor-pointer shrink-0"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}
