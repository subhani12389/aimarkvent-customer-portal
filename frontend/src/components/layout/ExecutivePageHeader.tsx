import React from 'react';
import { useLang } from '../../i18n/LangContext';
import { BrandLogo } from '../ui/BrandLogo';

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
    <header className={`exec-hero exec-fade-in rounded-2xl p-5 sm:p-7 text-white ${className}`}>
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <BrandLogo variant="watermark" className="bg-white/95 py-0.5 px-2" />
            <div className="inline-flex items-center gap-2 rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-turmeric">
              <img
                src="/brand/ap-government-logo.webp"
                alt="Government of Andhra Pradesh"
                className="w-4 h-4 rounded-full bg-white object-contain p-[1px] shrink-0"
              />
              <span className="truncate">
                {eyebrow ||
                  (isTe
                    ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం · ఎన్టీఆర్ జిల్లా పైలట్'
                    : 'Government of Andhra Pradesh · NTR District Pilot')}
              </span>
            </div>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold leading-tight text-white mt-2.5">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm sm:text-[15px] text-white/80 leading-relaxed">
              {subtitle}
            </p>
          )}
          {badge && <div className="mt-2.5">{badge}</div>}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {actions && <div className="w-full lg:w-auto text-ink">{actions}</div>}
          <div
            className="hidden sm:flex w-14 h-14 rounded-full bg-white/95 p-1 shadow-md ring-2 ring-turmeric/40 shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <img
              src="/brand/ap-government-logo.webp"
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </div>
    </header>
  );
};
