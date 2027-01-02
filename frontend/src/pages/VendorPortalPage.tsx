import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  MapPin,
  MessageSquareMore,
  Send,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { GarlandTimeline } from '../components/ui/GarlandTimeline';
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

type EnquiryFilter = 'all' | 'open' | 'quoted';

export const VendorPortalPage: React.FC = () => {
  const { t, lang } = useLang();
  const isTe = lang === 'te';
  const { user, isDemoMode, switchDemoRole } = useAuth();
  const { events, vendors, quotations, loading, error, refresh, submitVendorQuotation } =
    useData();

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    user?.vendorId || DEMO_VENDOR_ID
  );
  const [filter, setFilter] = useState<EnquiryFilter>('all');

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === selectedVendorId) || vendors[0],
    [selectedVendorId, vendors]
  );

  const openEnquiries = useMemo(
    () => events.filter((e) => ['submitted', 'quotes_received', 'confirmed'].includes(e.status)),
    [events]
  );

  const vendorQuotes = useMemo(
    () => (activeVendor ? quotations.filter((q) => q.vendorId === activeVendor.id) : []),
    [activeVendor, quotations]
  );

  const filteredEnquiries = useMemo(() => {
    return openEnquiries.filter((ev) => {
      const hasQuote = activeVendor
        ? quotations.some((q) => q.eventId === ev.id && q.vendorId === activeVendor.id)
        : false;
      if (filter === 'open') return !hasQuote;
      if (filter === 'quoted') return hasQuote;
      return true;
    });
  }, [activeVendor, filter, openEnquiries, quotations]);

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const activeEvent: EventRequest | undefined = useMemo(() => {
    if (openEnquiries.length === 0) return undefined;
    return openEnquiries.find((e) => e.id === selectedEventId) || filteredEnquiries[0] || openEnquiries[0];
  }, [filteredEnquiries, openEnquiries, selectedEventId]);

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
    'Sample terms: 30% advance after agreement, 50% one week before, 20% after the event.'
  );
  const [notes, setNotes] = useState<string>('');
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const syncForm = (ev: EventRequest | undefined, vendorId: string) => {
    setFormError(null);
    setToast(null);
    setDirty(false);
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
        'Sample terms: 30% advance after agreement, 50% one week before, 20% after the event.'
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

  const budgetDelta = activeEvent ? liveTotal - activeEvent.totalPlannedBudget : 0;

  // Vendor KPI counts
  const counts = useMemo(() => {
    const quoted = openEnquiries.filter((ev) =>
      vendorQuotes.some((q) => q.eventId === ev.id)
    ).length;
    const changes = vendorQuotes.filter((q) => q.status === 'changes_requested').length;
    const accepted = vendorQuotes.filter((q) => q.status === 'accepted').length;
    return {
      open: openEnquiries.length,
      quoted,
      changes,
      accepted,
    };
  }, [openEnquiries, vendorQuotes]);

  const handleVendorSwitch = (nextVendorId: string) => {
    if (dirty && !window.confirm(isTe ? 'సేవ్ చేయని మార్పులను విస్మరించాలా?' : 'You have unsaved quote edits. Switch vendor anyway?')) {
      return;
    }
    setSelectedVendorId(nextVendorId);
    syncForm(activeEvent, nextVendorId);
  };

  const handleEventSwitch = (ev: EventRequest) => {
    if (dirty && ev.id !== activeEvent?.id && !window.confirm(isTe ? 'సేవ్ చేయని మార్పులను విస్మరించాలా?' : 'You have unsaved quote edits. Open another request?')) {
      return;
    }
    setSelectedEventId(ev.id);
    if (activeVendor) syncForm(ev, activeVendor.id);
  };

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
      setDirty(false);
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
    <div className="space-y-6">
      <ExecutivePageHeader
        title={t.vendor.pageTitle}
        subtitle={t.vendor.pageSubtitle}
        actions={
          activeVendor ? (
            <div className="w-full sm:w-72">
              <label
                htmlFor="vendor-select"
                className="block text-[10px] font-bold uppercase tracking-wider text-turmeric mb-1"
              >
                {t.vendor.actingAs}
              </label>
              <select
                id="vendor-select"
                value={activeVendor.id}
                onChange={(e) => handleVendorSwitch(e.target.value)}
                className="w-full rounded-lg border border-white/25 bg-white px-3 py-2 text-sm font-medium text-ink shadow-sm"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {isTe ? v.businessNameTe : v.businessName}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex items-center gap-2">
                <VerificationBadge status={activeVendor.verificationStatus} />
              </div>
            </div>
          ) : undefined
        }
      />

      {/* Vendor KPI Strip (consistent with Customer Dashboard) */}
      <section aria-label={isTe ? 'వెండర్ సారాంశం' : 'Vendor summary'} className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="exec-kpi rounded-xl p-4" style={{ borderTop: '3px solid #142B59' }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'తెరిచి ఉన్న అభ్యర్థనలు' : 'Open requests'}
            </p>
            <ClipboardList className="w-4 h-4 text-[#142B59]" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-[#142B59] tabular-nums mt-2">
            {counts.open}
          </p>
        </div>

        <div className="exec-kpi rounded-xl p-4" style={{ borderTop: '3px solid #F28C0F' }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'పంపిన కొటేషన్లు' : 'Quotes sent'}
            </p>
            <FileCheck2 className="w-4 h-4 text-marigold-deep" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-2">
            {counts.quoted}
          </p>
        </div>

        <div className="exec-kpi rounded-xl p-4" style={{ borderTop: '3px solid #B3261E' }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'మార్పుల అభ్యర్థనలు' : 'Changes requested'}
            </p>
            <MessageSquareMore className="w-4 h-4 text-kumkum" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-kumkum tabular-nums mt-2">
            {counts.changes}
          </p>
        </div>

        <div className="exec-kpi rounded-xl p-4" style={{ borderTop: '3px solid #1F6B45' }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'ఆమోదించినవి' : 'Accepted quotes'}
            </p>
            <Sparkles className="w-4 h-4 text-mango" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-mango tabular-nums mt-2">
            {counts.accepted}
          </p>
        </div>
      </section>

      <div className="border-l-4 border-mango bg-mango-soft/60 px-4 py-2.5 text-xs text-ink flex items-center gap-2 rounded-r-lg">
        <Shield className="w-4 h-4 text-mango shrink-0" aria-hidden="true" />
        <span>{t.vendor.privacyGuardNote}</span>
      </div>

      {toast && (
        <div
          role="status"
          className="border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-r-lg"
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
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Open enquiries list */}
          <section className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-ink">
                {t.vendor.openEnquiriesHeading} ({filteredEnquiries.length})
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label={isTe ? 'అభ్యర్థన ఫిల్టర్లు' : 'Filter requests'}>
              {(
                [
                  { id: 'all', label: isTe ? `అన్నీ (${openEnquiries.length})` : `All (${openEnquiries.length})` },
                  { id: 'open', label: isTe ? 'కోట్ చేయాలి' : 'Open to quote' },
                  { id: 'quoted', label: isTe ? 'పంపినవి' : 'Quote sent' },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilter(chip.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                    filter === chip.id
                      ? 'toran-nav-active border-transparent'
                      : 'bg-surface border-hairline-strong text-ink-muted hover:text-ink hover:bg-warm-band'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="surface-card rounded-xl p-5 text-sm text-ink-muted">
                {isTe ? 'ఈ ఫిల్టర్‌లో అభ్యర్థనలు లేవు.' : 'No requests match this filter.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEnquiries.map((ev) => {
                  const selected = activeEvent?.id === ev.id;
                  const myQuote = activeVendor
                    ? quotations.find((q) => q.eventId === ev.id && q.vendorId === activeVendor.id)
                    : undefined;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleEventSwitch(ev)}
                      className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-marigold-soft/45 border-marigold shadow-xs ring-1 ring-marigold/20'
                          : 'bg-surface border-hairline hover:border-hairline-strong'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-heading text-sm sm:text-base font-bold text-ink">
                          {ev.title}
                        </p>
                        {myQuote ? (
                          <QuotationStatusBadge status={myQuote.status} />
                        ) : (
                          <span className="rounded-full bg-turmeric-soft border border-turmeric px-2 py-0.5 text-[11px] font-semibold text-ink shrink-0">
                            {t.vendor.readyToQuoteBadge}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-marigold-deep" aria-hidden="true" />
                          {formatDate(ev.eventDate, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-marigold-deep" aria-hidden="true" />
                          {getMandalLabel(ev.mandal, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-marigold-deep" aria-hidden="true" />
                          {ev.guestCount}
                        </span>
                      </div>
                      <p className="mt-2 pt-2 border-t border-hairline/70 text-xs text-ink-subtle flex items-center justify-between">
                        <span>{t.quotes.plannedBudgetLabel}</span>
                        <strong className="font-heading text-sm text-ink tabular-nums">
                          {formatINR(ev.totalPlannedBudget)}
                        </strong>
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Quote Editor Card */}
          {activeEvent && (
            <section className="lg:col-span-7 surface-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="pb-4 border-b border-hairline space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink">
                      {t.vendor.formHeading}
                    </h2>
                    <p className="text-sm text-ink-muted mt-0.5">
                      {activeEvent.title} · {getEventTypeLabel(activeEvent.eventType, lang)} ·{' '}
                      {activeEvent.guestCount} {isTe ? 'అతిథులు' : 'guests'}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-ink-subtle bg-warm-band px-2 py-0.5 rounded">
                    {activeEvent.referenceCode}
                  </span>
                </div>
                {activeEvent.notes && (
                  <p className="text-xs text-ink-muted bg-warm-band/70 border border-hairline px-3 py-2 rounded-lg leading-relaxed">
                    {activeEvent.notes}
                  </p>
                )}
              </div>

              <div className="toran-garland-wash rounded-xl border border-hairline px-3.5 py-2">
                <GarlandTimeline status={activeEvent.status} compact />
              </div>

              {existingQuote?.status === 'changes_requested' && existingQuote.customerFeedback && (
                <div className="border-l-4 border-marigold bg-marigold-soft px-4 py-3 text-sm text-ink rounded-r-lg">
                  <strong>{t.vendor.customerFeedbackBanner}</strong> {existingQuote.customerFeedback}
                </div>
              )}
              {existingQuote?.status === 'accepted' && (
                <div className="border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-semibold text-mango rounded-r-lg">
                  {t.vendor.acceptedBanner}
                </div>
              )}
              {existingQuote?.status === 'rejected' && (
                <div className="border-l-4 border-kumkum bg-kumkum-soft px-4 py-3 text-sm font-medium text-kumkum rounded-r-lg">
                  {t.vendor.rejectedBanner}
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="border-l-4 border-kumkum bg-kumkum-soft px-4 py-2.5 text-sm text-kumkum font-medium flex items-center gap-2 rounded-r-lg"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h3 className="font-heading text-sm font-bold text-ink mb-2">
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
                                onChange={(e) => {
                                  setDirty(true);
                                  setLines((prev) => ({
                                    ...prev,
                                    [svc]: { ...row, included: e.target.checked },
                                  }));
                                }}
                                className="h-4 w-4 accent-mango rounded"
                              />
                              <span>{getServiceLabel(svc, lang)}</span>
                            </label>
                            <span className="text-xs text-ink-subtle tabular-nums">
                              {isTe ? 'అంచనా' : 'Customer budget'}:{' '}
                              <strong className="text-ink-muted">
                                {formatINR(activeEvent.serviceBudgets[svc] || 0)}
                              </strong>
                            </span>
                          </div>

                          {row.included && (
                            <div className="grid sm:grid-cols-12 gap-2 pl-6">
                              <input
                                type="text"
                                aria-label={`${getServiceLabel(svc, lang)} ${t.vendor.descriptionLabel}`}
                                value={row.description}
                                onChange={(e) => {
                                  setDirty(true);
                                  setLines((prev) => ({
                                    ...prev,
                                    [svc]: { ...row, description: e.target.value },
                                  }));
                                }}
                                placeholder={t.vendor.descriptionLabel}
                                className="sm:col-span-8 form-field !py-2"
                              />
                              <div className="sm:col-span-4 flex">
                                <span className="inline-flex items-center px-2.5 rounded-l-lg border border-r-0 border-hairline-strong bg-warm-band text-xs font-semibold text-ink-muted">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`${getServiceLabel(svc, lang)} ${t.vendor.amountLabel}`}
                                  value={row.amount}
                                  onChange={(e) => {
                                    setDirty(true);
                                    setLines((prev) => ({
                                      ...prev,
                                      [svc]: { ...row, amount: e.target.value },
                                    }));
                                  }}
                                  className="w-full rounded-r-lg border border-hairline-strong bg-white px-2.5 py-2 text-sm text-ink tabular-nums text-right"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="py-4 px-3 flex flex-wrap items-center justify-between gap-2 bg-warm-band/65 rounded-b-lg">
                      <div>
                        <span className="font-heading font-bold text-ink block">
                          {t.vendor.totalQuoteLabel}
                        </span>
                        {liveTotal > 0 && (
                          <span
                            className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                              budgetDelta > 0 ? 'text-kumkum' : 'text-mango'
                            }`}
                          >
                            {budgetDelta > 0 ? (
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {budgetDelta > 0
                              ? isTe
                                ? `బడ్జెట్ కంటే ${formatINR(budgetDelta)} ఎక్కువ`
                                : `${formatINR(budgetDelta)} over budget`
                              : isTe
                                ? `బడ్జెట్ లోపే (${formatINR(Math.abs(budgetDelta))} తక్కువ)`
                                : `${formatINR(Math.abs(budgetDelta))} under budget`}
                          </span>
                        )}
                      </div>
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
                      onChange={(e) => {
                        setDirty(true);
                        setValidUntil(e.target.value);
                      }}
                      className="form-field !py-2"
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
                    onChange={(e) => {
                      setDirty(true);
                      setTerms(e.target.value);
                    }}
                    placeholder={t.vendor.termsPlaceholder}
                    className="form-field"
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
                    onChange={(e) => {
                      setDirty(true);
                      setNotes(e.target.value);
                    }}
                    placeholder={t.vendor.notesPlaceholder}
                    className="form-field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-lg toran-btn-primary px-6 py-2.5 text-sm font-heading font-bold cursor-pointer"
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
