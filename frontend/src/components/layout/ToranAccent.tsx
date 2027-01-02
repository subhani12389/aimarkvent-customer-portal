import React from 'react';

interface ToranAccentProps {
  className?: string;
  variant?: 'light' | 'subtle' | 'warm';
  showBars?: boolean;
}

/**
 * Refined 5-colour accent bar + minimalist geometric brand rule.
 * Keeps the multi-colour identity bars while replacing floral garland art
 * with a clean, architectural divider suited for a modern portal.
 */
export const ToranAccent: React.FC<ToranAccentProps> = ({
  className = '',
  variant = 'subtle',
  showBars = false,
}) => {
  const lineClass =
    variant === 'light'
      ? 'from-transparent via-white/30 to-transparent'
      : 'from-transparent via-hairline-strong to-transparent';

  return (
    <div className={className} aria-hidden="true">
      {showBars && (
        <div className="grid grid-cols-5 gap-1.5 mb-3">
          <span className="h-1 rounded-full bg-[#2563EB]" />
          <span className="h-1 rounded-full bg-[#22C55E]" />
          <span className="h-1 rounded-full bg-[#F6C21C]" />
          <span className="h-1 rounded-full bg-[#F28C0F]" />
          <span className="h-1 rounded-full bg-[#DC2626]" />
        </div>
      )}

      <div className="flex items-center gap-2 py-1">
        <span className={`h-px flex-1 bg-gradient-to-r ${lineClass}`} />
        <span className="flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-white/40" />
          <span className="w-2 h-2 rotate-45 rounded-[2px] bg-marigold ring-2 ring-turmeric/40" />
          <span className="w-1 h-1 rounded-full bg-white/40" />
        </span>
        <span className={`h-px flex-1 bg-gradient-to-l ${lineClass}`} />
      </div>
    </div>
  );
};
