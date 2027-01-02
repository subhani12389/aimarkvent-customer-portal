import React from 'react';

interface BrandLogoProps {
  /**
   * - 'card': horizontal lockup for dark sidebar / hero (crisp square emblem tile + wordmark)
   * - 'header': compact horizontal lockup for mobile top bar
   * - 'watermark': minimal inline mark + wordmark for modal/drawer/footer
   * - 'full': tightly cropped full stacked logo on crisp white surface
   */
  variant?: 'card' | 'header' | 'watermark' | 'full';
  tone?: 'light' | 'dark';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  tone = variant === 'card' ? 'dark' : 'light',
  className = '',
}) => {
  const isDark = tone === 'dark';

  if (variant === 'full') {
    return (
      <div className={`inline-flex items-center justify-center rounded-xl bg-white p-3 border border-hairline shadow-xs ${className}`}>
        <img
          src="/brand/aimarkvent-logo-trimmed.png"
          alt="AI MARKVENT — applied ideas aligned"
          loading="eager"
          decoding="sync"
          className="h-24 w-auto object-contain select-none"
        />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
        <span className="w-11 h-11 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-white/25 flex items-center justify-center shrink-0">
          <img
            src="/brand/aimarkvent-mark.png"
            alt="AI MARKVENT logo"
            loading="eager"
            decoding="sync"
            className="w-full h-full object-contain select-none"
          />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block font-heading text-[18px] font-bold tracking-[0.03em] truncate">
            <span className={isDark ? 'text-white' : 'text-[#142B59]'}>A</span>
            <span className="text-[#F28C0F]">I</span>{' '}
            <span className={isDark ? 'text-white' : 'text-[#142B59]'}>MARK</span>
            <span className="text-[#F28C0F]">VENT</span>
          </span>
          <span
            className={`block text-[10.5px] font-medium tracking-[0.05em] truncate mt-0.5 ${
              isDark ? 'text-white/75' : 'text-ink-subtle'
            }`}
          >
            applied ideas aligned
          </span>
        </span>
      </div>
    );
  }

  if (variant === 'watermark') {
    return (
      <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
        <span className="w-5 h-5 rounded-md bg-white border border-hairline/80 p-0.5 flex items-center justify-center shrink-0">
          <img
            src="/brand/aimarkvent-mark.png"
            alt=""
            loading="eager"
            decoding="sync"
            className="w-full h-full object-contain select-none"
          />
        </span>
        <span className="font-heading text-[11px] font-bold tracking-[0.04em] leading-none">
          <span className={isDark ? 'text-white' : 'text-[#142B59]'}>A</span>
          <span className="text-[#F28C0F]">I</span>{' '}
          <span className={isDark ? 'text-white' : 'text-[#142B59]'}>MARK</span>
          <span className="text-[#F28C0F]">VENT</span>
        </span>
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <span className="w-9 h-9 rounded-lg bg-white border border-hairline p-1 flex items-center justify-center shrink-0 shadow-2xs">
        <img
          src="/brand/aimarkvent-mark.png"
          alt="AI MARKVENT logo"
          loading="eager"
          decoding="sync"
          className="w-full h-full object-contain select-none"
        />
      </span>
      <span className="leading-none">
        <span className="block font-heading text-[14.5px] font-bold tracking-[0.02em]">
          <span className={isDark ? 'text-white' : 'text-[#142B59]'}>A</span>
          <span className="text-[#F28C0F]">I</span>{' '}
          <span className={isDark ? 'text-white' : 'text-[#142B59]'}>MARK</span>
          <span className="text-[#F28C0F]">VENT</span>
        </span>
        <span
          className={`block text-[9.5px] tracking-[0.04em] mt-0.5 ${
            isDark ? 'text-white/75' : 'text-ink-subtle'
          }`}
        >
          applied ideas aligned
        </span>
      </span>
    </div>
  );
};
