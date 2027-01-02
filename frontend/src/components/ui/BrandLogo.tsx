import React from 'react';

interface BrandLogoProps {
  /**
   * - 'card': full logo inside a crisp white rounded frame (best for dark sidebar / hero)
   * - 'header': clean compact full logo for mobile top bar / modal / drawer headers
   * - 'watermark': refined small inline stamp shown consistently at the top of each page component
   */
  variant?: 'card' | 'header' | 'watermark';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  if (variant === 'card') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl bg-white px-3.5 py-2.5 shadow-md ${className}`}
      >
        <img
          src="/brand/aimarkvent-logo-full.png"
          alt="AI MARKVENT — applied ideas aligned"
          className="h-14 sm:h-16 w-auto max-w-full object-contain select-none"
        />
      </div>
    );
  }

  if (variant === 'watermark') {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-lg bg-white border border-hairline px-2 py-1 shadow-2xs ${className}`}
      >
        <img
          src="/brand/aimarkvent-logo-full.png"
          alt="AI MARKVENT — applied ideas aligned"
          className="h-7 w-auto object-contain select-none"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <img
        src="/brand/aimarkvent-logo-full.png"
        alt="AI MARKVENT — applied ideas aligned"
        className="h-9 w-auto object-contain select-none rounded bg-white px-1 py-0.5"
      />
    </div>
  );
};
