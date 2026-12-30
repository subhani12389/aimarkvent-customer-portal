import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Store,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ToranAccent } from '../components/layout/ToranAccent';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LangContext';
import { interpolate } from '../i18n/translations';
import { isValidEmail, normalizeIndianPhone } from '../lib/format';

type AuthTab = 'login' | 'register' | 'recover';
type AuthMethod = 'phone' | 'email';

export const AuthPage: React.FC = () => {
  const { t, toggleLang } = useLang();
  const {
    isSupabaseReady,
    signInDemo,
    sendPhoneOtp,
    verifyPhoneOtp,
    signInWithEmail,
    registerWithEmail,
    recoverAccount,
  } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AuthTab>('login');
  const [method, setMethod] = useState<AuthMethod>('phone');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetFeedback = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const handleSendOtp = async () => {
    resetFeedback();
    if (tab === 'register' && fullName.trim().length < 2) {
      setError(t.auth.errName);
      return;
    }
    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      setError(t.auth.errPhone);
      return;
    }
    if (!consentAccepted && tab === 'register') {
      setError(t.auth.consentRequired);
      return;
    }
    setSubmitting(true);
    const res = await sendPhoneOtp(normalized);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setOtpSentTo(normalized);
    setSuccessMsg(interpolate(t.auth.otpSentNote, { phone: normalized }));
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!otpSentTo) {
      await handleSendOtp();
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError(t.auth.errOtp);
      return;
    }
    if (!consentAccepted && tab === 'register') {
      setError(t.auth.consentRequired);
      return;
    }
    setSubmitting(true);
    const res = await verifyPhoneOtp(otpSentTo, otp.trim(), fullName);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    navigate('/events');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (tab === 'recover') {
      if (!isValidEmail(email)) {
        setError(t.auth.errEmail);
        return;
      }
      setSubmitting(true);
      const res = await recoverAccount(email.trim());
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      setSuccessMsg(t.auth.recoverSuccess);
      return;
    }

    if (tab === 'register' && fullName.trim().length < 2) {
      setError(t.auth.errName);
      return;
    }
    if (!isValidEmail(email)) {
      setError(t.auth.errEmail);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.errPassword);
      return;
    }
    if (tab === 'register' && !consentAccepted) {
      setError(t.auth.consentRequired);
      return;
    }

    setSubmitting(true);
    if (tab === 'login') {
      const res = await signInWithEmail(email.trim(), password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      navigate('/events');
    } else {
      const res = await registerWithEmail(email.trim(), password, fullName.trim());
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.message) {
        setSuccessMsg(res.message);
      } else {
        navigate('/events');
      }
    }
  };

  const handleDemo = (role: 'customer' | 'vendor' | 'staff') => {
    signInDemo(role);
    navigate(role === 'vendor' ? '/vendor' : role === 'staff' ? '/staff' : '/dashboard');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row relative">
      <div className="fixed top-0 inset-x-0 h-1.5 toran-ribbon z-40" aria-hidden="true" />
      {/* Left Hero Panel — Co-Branded AiMarkVent × Government of Andhra Pradesh */}
      <section className="toran-hero-bg text-canvas lg:w-[46%] xl:w-[44%] px-6 sm:px-10 pt-10 pb-8 lg:py-12 flex flex-col justify-between relative overflow-hidden">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col items-start gap-3">
              <img
                src="/brand/logo-full-white.png"
                alt="AiMarkVent — applied ideas aligned"
                className="h-16 sm:h-20 w-auto object-contain drop-shadow-sm"
              />
              <div className="ap-crest-dark rounded-2xl px-3.5 py-2.5 flex items-center gap-3">
                <span className="w-12 h-12 rounded-full bg-white p-1 shadow-md ring-1 ring-turmeric/50 shrink-0 flex items-center justify-center">
                  <img
                    src="/brand/ap-government-logo.webp"
                    alt="Government of Andhra Pradesh emblem"
                    className="w-full h-full object-contain"
                  />
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-turmeric">
                    Government of Andhra Pradesh
                  </p>
                  <p className="font-heading text-sm font-bold text-white">
                    {t.pilotBadge}
                  </p>
                  <p className="text-[11px] text-white/75">
                    Single-Window Event Coordination Pilot
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.switchLangAria}
              className="inline-flex items-center gap-1.5 rounded-md border border-canvas/30 px-3 py-1.5 text-xs font-semibold text-canvas hover:bg-mango-deep transition-colors cursor-pointer shrink-0"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.switchLang}</span>
            </button>
          </div>

          <ToranAccent variant="light" showBars className="my-7 max-w-md" />

          <h1 className="font-heading text-3xl sm:text-4xl font-bold leading-tight text-canvas max-w-md">
            {t.auth.heading}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-canvas/85 leading-relaxed max-w-md">
            {t.auth.subheading}
          </p>

          <div className="mt-7 grid grid-cols-3 gap-2.5 max-w-md">
            <div className="ap-crest-dark rounded-xl px-3 py-2.5 text-center">
              <p className="font-heading text-lg font-bold text-turmeric">1</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">Single Window</p>
            </div>
            <div className="ap-crest-dark rounded-xl px-3 py-2.5 text-center">
              <p className="font-heading text-lg font-bold text-[#4ADE80]">5+</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">NOC Bodies</p>
            </div>
            <div className="ap-crest-dark rounded-xl px-3 py-2.5 text-center">
              <p className="font-heading text-lg font-bold text-white">EN/తె</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">Bilingual</p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-canvas/20 max-w-md space-y-2.5">
          <div className="flex items-start gap-2.5 text-sm text-canvas/90">
            <ShieldCheck className="w-4 h-4 text-turmeric shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="font-heading font-semibold text-canvas">{t.auth.privacyTitle}</p>
              <p className="text-xs text-canvas/80 leading-relaxed mt-0.5">{t.auth.privacyNote}</p>
            </div>
          </div>
          <p className="text-xs text-canvas/65">
            {isSupabaseReady ? 'Connected to Supabase Auth & RLS.' : t.sampleDataBadge + ' · ' + t.stage1Label}
          </p>
        </div>
      </section>

      {/* Right Auth Form Column */}
      <main className="flex-1 flex items-center justify-center px-5 sm:px-10 py-10 lg:py-12">
        <div className="w-full max-w-md">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Account access"
            className="flex gap-6 border-b border-hairline mb-6"
          >
            {(
              [
                { id: 'login', label: t.auth.tabLogin },
                { id: 'register', label: t.auth.tabRegister },
                { id: 'recover', label: t.auth.tabRecover },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={tab === item.id}
                onClick={() => {
                  setTab(item.id);
                  setOtpSentTo(null);
                  setOtp('');
                  resetFeedback();
                }}
                className={`pb-3 text-sm font-heading font-semibold border-b-2 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'border-marigold text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Method Switch (Login / Register) */}
          {tab !== 'recover' && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-warm-band mb-5">
              <button
                type="button"
                onClick={() => {
                  setMethod('phone');
                  setOtpSentTo(null);
                  resetFeedback();
                }}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  method === 'phone' ? 'bg-canvas text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Smartphone className="w-4 h-4" aria-hidden="true" />
                <span>{t.auth.methodPhone}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethod('email');
                  resetFeedback();
                }}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  method === 'email' ? 'bg-canvas text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{t.auth.methodEmail}</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border-l-4 border-kumkum bg-kumkum-soft px-3.5 py-2.5 text-sm text-kumkum font-medium"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 rounded-md border-l-4 border-mango bg-mango-soft px-3.5 py-2.5 text-sm text-mango font-medium flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Phone OTP Form */}
          {tab !== 'recover' && method === 'phone' ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-semibold text-ink mb-1">
                    {t.auth.fullNameLabel}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.auth.fullNamePlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-phone" className="block text-sm font-semibold text-ink mb-1">
                  {t.auth.phoneLabel}
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-hairline-strong bg-warm-band text-sm font-semibold text-ink-muted">
                    +91
                  </span>
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.auth.phonePlaceholder}
                    disabled={Boolean(otpSentTo)}
                    className="w-full rounded-r-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70 disabled:bg-warm-band/60"
                  />
                </div>
              </div>

              {otpSentTo && (
                <div>
                  <label htmlFor="auth-otp" className="block text-sm font-semibold text-ink mb-1">
                    {t.auth.otpLabel}
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder={t.auth.otpPlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm tracking-widest font-semibold text-ink placeholder:tracking-normal placeholder:font-normal placeholder:text-ink-subtle/70"
                  />
                </div>
              )}

              {tab === 'register' && (
                <label className="flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-mango shrink-0"
                  />
                  <span>
                    {t.auth.consentPrefix}
                    <span className="underline text-ink font-medium">{t.auth.termsLink}</span>
                    {t.auth.consentMid}
                    <span className="underline text-ink font-medium">{t.auth.privacyLink}</span>
                    {t.auth.consentSuffix}
                  </span>
                </label>
              )}

              {!otpSentTo ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSendOtp}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary font-heading font-bold py-2.5 px-4 cursor-pointer"
                >
                  <span>{t.auth.sendOtp}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary font-heading font-bold py-2.5 px-4 cursor-pointer"
                >
                  <span>{t.auth.verifyOtp}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </form>
          ) : (
            /* Email / Password / Recovery Form */
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-email-name" className="block text-sm font-semibold text-ink mb-1">
                    {t.auth.fullNameLabel}
                  </label>
                  <input
                    id="auth-email-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.auth.fullNamePlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-ink mb-1">
                  {t.auth.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
                />
              </div>

              {tab !== 'recover' && (
                <div>
                  <label htmlFor="auth-password" className="block text-sm font-semibold text-ink mb-1">
                    {t.auth.passwordLabel}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
                  />
                </div>
              )}

              {tab === 'register' && (
                <label className="flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-mango shrink-0"
                  />
                  <span>
                    {t.auth.consentPrefix}
                    <span className="underline text-ink font-medium">{t.auth.termsLink}</span>
                    {t.auth.consentMid}
                    <span className="underline text-ink font-medium">{t.auth.privacyLink}</span>
                    {t.auth.consentSuffix}
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary font-heading font-bold py-2.5 px-4 cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>
                  {tab === 'login'
                    ? t.auth.loginBtn
                    : tab === 'register'
                      ? t.auth.registerBtn
                      : t.auth.recoverBtn}
                </span>
              </button>
            </form>
          )}

          {/* Quick Demo Entry for Stage 1 Review */}
          <div className="mt-8 pt-6 border-t border-hairline">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              {t.auth.demoDivider}
            </p>
            <p className="text-xs text-ink-muted mt-1">{t.auth.demoHint}</p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleDemo('customer')}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md border border-mango bg-mango-soft/70 hover:bg-mango-soft px-3.5 py-2.5 text-sm font-semibold text-mango transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                <span>{t.auth.demoCustomerBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemo('vendor')}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md border border-hairline-strong bg-warm-band/70 hover:bg-warm-band px-3.5 py-2.5 text-sm font-semibold text-ink transition-colors cursor-pointer"
              >
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>{t.auth.demoVendorBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
