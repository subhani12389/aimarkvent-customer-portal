import React from 'react';
import { useLang } from '../../i18n/LangContext';

interface ExecutivePageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const ExecutivePageHeader: React.FC<ExecutivePageHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  badge,
  actions,
  className = '',
}) => {
  const { lang } = useLang();
  const isTe = lang === 'te';

  return (
    <header className={`exec-hero exec-fade-in rounded-xl p-5 sm:p-6 text-white ${className}`}>
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-turmeric">
            <img
              src="/brand/ap-government-logo.webp"
              alt="Government of Andhra Pradesh"
              loading="eager"
              decoding="sync"
              className="w-4 h-4 rounded-full bg-white object-contain p-[1px] shrink-0"
            />
            <span className="truncate">
              {eyebrow ||
                (isTe
                  ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం · ఎన్టీఆర్ జిల్లా పైలట్'
                  : 'Government of Andhra Pradesh · NTR District Pilot')}
            </span>
          </div>
          <h1 className="font-heading text-2xl sm:text-[28px] font-bold leading-tight text-white mt-2.5">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-white/82 leading-relaxed">
              {subtitle}
            </p>
          )}
          {badge && <div className="mt-2.5">{badge}</div>}
        </div>

        {actions && <div className="w-full lg:w-auto shrink-0">{actions}</div>}
      </div>
    </header>
  );
};
