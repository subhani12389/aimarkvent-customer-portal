import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/LangContext';
import { BrandLogo } from '../components/ui/BrandLogo';

export const NotFoundPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';

  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md surface-card rounded-xl p-8 text-center space-y-4">
        <BrandLogo variant="header" className="justify-center" />
        <div className="mx-auto w-12 h-12 rounded-full bg-marigold-soft text-marigold-deep flex items-center justify-center">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">404</p>
        <h1 className="font-heading text-2xl font-bold text-ink">
          {isTe ? 'ఈ పేజీ కనుగొనబడలేదు' : 'Page not found'}
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          {isTe
            ? 'మీరు వెతుకుతున్న లింక్ మారి ఉండవచ్చు లేదా అందుబాటులో లేదు.'
            : 'The link you opened may have moved or is no longer available.'}
        </p>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-lg btn-primary px-5 py-2.5 text-sm font-heading font-bold"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'డ్యాష్‌బోర్డ్‌కు వెళ్లండి' : 'Back to Dashboard'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
