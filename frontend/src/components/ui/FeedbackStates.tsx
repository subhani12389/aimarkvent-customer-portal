import React from 'react';
import { AlertTriangle, Flower2, RefreshCw } from 'lucide-react';
import { useLang } from '../../i18n/LangContext';
import { BrandLogo } from './BrandLogo';

export const LoadingState: React.FC<{ label?: string }> = ({ label }) => {
  const { t } = useLang();
  return (
    <div
      role="status"
      aria-live="polite"
      className="py-12 px-4 flex flex-col items-center justify-center text-center"
    >
      <div className="w-10 h-10 rounded-full bg-marigold-soft border-2 border-marigold flex items-center justify-center mb-3 animate-pulse">
        <Flower2 className="w-5 h-5 text-ink" aria-hidden="true" />
      </div>
      <BrandLogo variant="watermark" className="mb-3" />
      <p className="text-sm font-medium text-ink-muted">{label || t.loading}</p>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}> = ({ icon, title, body, action }) => (
  <div className="py-12 px-6 border-y border-dashed border-hairline-strong bg-warm-band/40 text-left sm:text-center flex flex-col sm:items-center">
    <div className="w-11 h-11 rounded-full bg-marigold-soft border border-marigold/50 flex items-center justify-center mb-4 text-ink">
      {icon || <Flower2 className="w-5 h-5" aria-hidden="true" />}
    </div>
    <BrandLogo variant="watermark" className="mb-3" />
    <h3 className="font-heading text-lg font-semibold text-ink">{title}</h3>
    <p className="mt-1.5 text-sm text-ink-muted max-w-md">{body}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{ message?: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => {
  const { t } = useLang();
  return (
    <div
      role="alert"
      className="py-8 px-5 border-l-4 border-kumkum bg-kumkum-soft/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-kumkum shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-heading font-semibold text-kumkum">{t.errorGeneric}</p>
          {message && <p className="text-sm text-ink mt-0.5">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-md border border-kumkum/40 bg-canvas px-4 py-2 text-sm font-semibold text-kumkum hover:bg-kumkum-soft transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>{t.retry}</span>
        </button>
      )}
    </div>
  );
};
