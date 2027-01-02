import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Send,
  Shield,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { QuotationStatusBadge, VerificationBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getEventTypeLabel, getMandalLabel, getServiceLabel } from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';
import { DEMO_VENDOR_ID } from '../lib/sampleData';
import type { EventRequest, QuoteLineItem, ServiceId } from '../types';

interface DraftLine {
  included: boolean;
  description: string;
  amount: string;
}

export const VendorPortalPage: React.FC = () => {
  const { t, lang } = useLang();
  const { user, isDemoMode, switchDemoRole } = useAuth();
  const { events, vendors, quotations, loading, error, refresh, submitVendorQuotation } =
    useData();

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    user?.vendorId || DEMO_VENDOR_ID
  );

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === selectedVendorId) || vendors[0],
    [selectedVendorId, vendors]
  );

  const openEnquiries = useMemo(
    () => events.filter((e) => ['submitted', 'quotes_received', 'confirmed'].includes(e.status)),
    [events]
  );

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const activeEvent: EventRequest | undefined = useMemo(() => {
    if (openEnquiries.length === 0) return undefined;
    return openEnquiries.find((e) => e.id === selectedEventId) || openEnquiries[0];
  }, [openEnquiries, selectedEventId]);

  const existingQuote = useMemo(
    () =>
      activeEvent && activeVendor
        ? quotations.find((q) => q.eventId === activeEvent.id && q.vendorId === activeVendor.id)
        : undefined,
    [activeEvent, activeVendor, quotations]
  );

  const defaultValidUntil = useMemo(
    () => new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
    []
  );

  const [lines, setLines] = useState<Record<ServiceId, DraftLine>>(
    {} as Record<ServiceId, DraftLine>
  );
  const [validUntil, setValidUntil] = useState<string>(defaultValidUntil);
  const [terms, setTerms] = useState<string>(
    'Indicative terms: 30% advance after agreement, 50% one week prior, 20% after completion.'
  );
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const syncForm = (ev: EventRequest | undefined, vendorId: string) => {
    setFormError(null);
    setToast(null);
    if (!ev) return;
    const eq = quotations.find((q) => q.eventId === ev.id && q.vendorId === vendorId);
    const nextLines = {} as Record<ServiceId, DraftLine>;
    for (const svc of ev.selectedServices) {
      const li = eq?.lineItems.find((x) => x.serviceId === svc);
      nextLines[svc] = {
        included: li ? true : !eq,
        description: li?.description || `${getServiceLabel(svc, lang)} (${ev.guestCount})`,
        amount: li ? String(li.amount) : String(ev.serviceBudgets[svc] || 20000),
      };
    }
    setLines(nextLines);
    setValidUntil(eq?.validUntil || defaultValidUntil);
    setTerms(
      eq?.terms ||
        'Indicative terms: 30% advance after agreement, 50% one week prior, 20% after completion.'
    );
    setNotes(eq?.notes || '');
  };

  useEffect(() => {
    if (activeEvent && activeVendor) {
      syncForm(activeEvent, activeVendor.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvent?.id, activeVendor?.id]);

  const liveTotal = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.selectedServices.reduce((sum, svc) => {
      const row = lines[svc];
      if (!row?.included) return sum;
      return sum + (Number(row.amount) || 0);
    }, 0);
  }, [activeEvent, lines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !activeVendor) return;
    setFormError(null);
    setToast(null);

    const lineItems: QuoteLineItem[] = activeEvent.selectedServices
      .filter((svc) => lines[svc]?.included && Number(lines[svc].amount) > 0)
      .map((svc) => ({
        serviceId: svc,
        description: lines[svc].description.trim() || getServiceLabel(svc, lang),
        amount: Number(lines[svc].amount),
      }));

    if (lineItems.length === 0) {
      setFormError(t.vendor.errNoItems);
      return;
    }
    if (!validUntil) {
      setFormError(t.vendor.errValidUntil);
      return;
    }
    if (terms.trim().length < 5) {
      setFormError(t.vendor.errTerms);
      return;
    }

    setSaving(true);
    try {
      await submitVendorQuotation({
        eventId: activeEvent.id,
        vendorId: activeVendor.id,
        lineItems,
        terms: terms.trim(),
        notes: notes.trim() || undefined,
        validUntil,
      });
      setToast(t.vendor.quoteSentToast);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div>
      <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BrandLogo variant="watermark" className="mb-2" />
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
            {t.vendor.pageTitle}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-ink-muted">{t.vendor.pageSubtitle}</p>
        </div>

        {activeVendor && (
          <div className="w-full sm:w-80">
            <label
              htmlFor="vendor-select"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-subtle mb-1"
            >
              {t.vendor.actingAs}
            </label>
            <select
              id="vendor-select"
              value={activeVendor.id}
              onChange={(e) => {
                setSelectedVendorId(e.target.value);
                syncForm(activeEvent, e.target.value);
              }}
              className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm font-medium text-ink"
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {lang === 'te' ? v.businessNameTe : v.businessName}
                </option>
              ))}
            </select>
            <div className="mt-1.5 flex items-center gap-2">
              <VerificationBadge status={activeVendor.verificationStatus} />
              <span className="text-[11px] text-ink-subtle">{t.vendor.verificationHint}</span>
            </div>
          </div>
        )}
      </header>
      <div className="toran-divider -mt-3 mb-6 w-28" aria-hidden="true" />

      <div className="mb-6 border-l-4 border-mango bg-mango-soft/45 px-4 py-2.5 text-xs text-ink flex items-center gap-2">
        <Shield className="w-4 h-4 text-mango shrink-0" aria-hidden="true" />
        <span>{t.vendor.privacyGuardNote}</span>
      </div>

      {toast && (
        <div
          role="status"
          className="mb-6 border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          {isDemoMode && (
            <button
              type="button"
              onClick={() => switchDemoRole('customer')}
              className="text-xs font-bold underline cursor-pointer self-start sm:self-auto"
            >
              {t.roleCustomer} →
            </button>
          )}
        </div>
      )}

      {openEnquiries.length === 0 ? (
        <EmptyState title={t.vendor.noEnquiriesTitle} body={t.vendor.noEnquiriesBody} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Open enquiries list */}
          <section className="lg:col-span-5">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-ink-subtle mb-3">
              {t.vendor.openEnquiriesHeading} ({openEnquiries.length})
            </h2>
            <div className="divide-y divide-hairline border-y border-hairline">
              {openEnquiries.map((ev) => {
                const selected = activeEvent?.id === ev.id;
                const myQuote = activeVendor
                  ? quotations.find((q) => q.eventId === ev.id && q.vendorId === activeVendor.id)
                  : undefined;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(ev.id);
                      if (activeVendor) syncForm(ev, activeVendor.id);
                    }}
                    className={`w-full text-left py-4 px-3 transition-colors cursor-pointer ${
                      selected ? 'bg-marigold-soft/65 border-l-4 border-l-marigold' : 'hover:bg-warm-band/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-heading text-base font-semibold text-ink">{ev.title}</p>
                      {myQuote ? (
                        <QuotationStatusBadge status={myQuote.status} />
                      ) : (
                        <span className="rounded-full bg-turmeric-soft border border-turmeric px-2 py-0.5 text-[11px] font-semibold text-ink shrink-0">
                          {t.vendor.readyToQuoteBadge}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatDate(ev.eventDate, lang)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {getMandalLabel(ev.mandal, lang)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        {ev.guestCount}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-subtle">
                      {t.quotes.plannedBudgetLabel}:{' '}
                      <strong className="text-ink tabular-nums">
                        {formatINR(ev.totalPlannedBudget)}
                      </strong>
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Itemized Quote Form */}
          {activeEvent && (
            <section className="lg:col-span-7">
              <div className="pb-4 mb-5 border-b border-hairline">
                <h2 className="font-heading text-xl font-bold text-ink">
                  {t.vendor.formHeading}
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">
                  {activeEvent.title} · {getEventTypeLabel(activeEvent.eventType, lang)} ·{' '}
                  {activeEvent.guestCount} {lang === 'te' ? 'అతిథులు' : 'guests'}
                </p>
                {activeEvent.notes && (
                  <p className="mt-2 text-xs text-ink-muted bg-warm-band/60 px-3 py-2 rounded">
                    {activeEvent.notes}
                  </p>
                )}
              </div>

              {existingQuote?.status === 'changes_requested' && existingQuote.customerFeedback && (
                <div className="mb-5 border-l-4 border-marigold bg-marigold-soft px-4 py-3 text-sm text-ink">
                  <strong>{t.vendor.customerFeedbackBanner}</strong> {existingQuote.customerFeedback}
                </div>
              )}
              {existingQuote?.status === 'accepted' && (
                <div className="mb-5 border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-semibold text-mango">
                  {t.vendor.acceptedBanner}
                </div>
              )}
              {existingQuote?.status === 'rejected' && (
                <div className="mb-5 border-l-4 border-kumkum bg-kumkum-soft px-4 py-3 text-sm font-medium text-kumkum">
                  {t.vendor.rejectedBanner}
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="mb-4 border-l-4 border-kumkum bg-kumkum-soft px-4 py-2.5 text-sm text-kumkum font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h3 className="font-heading text-sm font-semibold text-ink mb-2">
                    {t.vendor.lineItemsHeading}
                  </h3>
                  <div className="divide-y divide-hairline border-y border-hairline">
                    {activeEvent.selectedServices.map((svc) => {
                      const row = lines[svc] || {
                        included: true,
                        description: getServiceLabel(svc, lang),
                        amount: String(activeEvent.serviceBudgets[svc] || 20000),
                      };

                      return (
                        <div key={svc} className="py-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.included}
                                onChange={(e) =>
                                  setLines((prev) => ({
                                    ...prev,
                                    [svc]: { ...row, included: e.target.checked },
                                  }))
                                }
                                className="h-4 w-4 accent-mango rounded"
                              />
                              <span>{getServiceLabel(svc, lang)}</span>
                            </label>
                            <span className="text-xs text-ink-subtle tabular-nums">
                              {lang === 'te' ? 'అంచనా' : 'Target'}:{' '}
                              {formatINR(activeEvent.serviceBudgets[svc] || 0)}
                            </span>
                          </div>

                          {row.included && (
                            <div className="grid sm:grid-cols-12 gap-2 pl-6">
                              <input
                                type="text"
                                aria-label={`${getServiceLabel(svc, lang)} ${t.vendor.descriptionLabel}`}
                                value={row.description}
                                onChange={(e) =>
                                  setLines((prev) => ({
                                    ...prev,
                                    [svc]: { ...row, description: e.target.value },
                                  }))
                                }
                                placeholder={t.vendor.descriptionLabel}
                                className="sm:col-span-8 rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                              />
                              <div className="sm:col-span-4 flex">
                                <span className="inline-flex items-center px-2.5 rounded-l-md border border-r-0 border-hairline-strong bg-warm-band text-xs font-semibold text-ink-muted">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`${getServiceLabel(svc, lang)} ${t.vendor.amountLabel}`}
                                  value={row.amount}
                                  onChange={(e) =>
                                    setLines((prev) => ({
                                      ...prev,
                                      [svc]: { ...row, amount: e.target.value },
                                    }))
                                  }
                                  className="w-full rounded-r-md border border-hairline-strong bg-canvas px-2.5 py-2 text-sm text-ink tabular-nums text-right"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="py-4 px-2 flex items-center justify-between bg-warm-band/60">
                      <span className="font-heading font-semibold text-ink">
                        {t.vendor.totalQuoteLabel}
                      </span>
                      <span className="font-heading text-2xl font-bold text-ink tabular-nums">
                        {formatINR(liveTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="q-valid"
                      className="block text-sm font-semibold text-ink mb-1"
                    >
                      {t.vendor.validUntilLabel} *
                    </label>
                    <input
                      id="q-valid"
                      type="date"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2 text-sm text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="q-terms" className="block text-sm font-semibold text-ink mb-1">
                    {t.vendor.termsLabel} *
                  </label>
                  <textarea
                    id="q-terms"
                    rows={2}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    placeholder={t.vendor.termsPlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="q-notes" className="block text-sm font-semibold text-ink mb-1">
                    {t.vendor.notesLabel}
                  </label>
                  <textarea
                    id="q-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.vendor.notesPlaceholder}
                    className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2 text-sm text-ink"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-6 py-2.5 text-sm font-heading font-bold cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{existingQuote ? t.vendor.reviseQuoteBtn : t.vendor.sendQuoteBtn}</span>
                </button>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
