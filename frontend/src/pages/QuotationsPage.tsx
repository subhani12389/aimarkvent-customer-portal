import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  MapPin,
  MessageSquareMore,
  Minus,
  Printer,
  Store,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { Modal } from '../components/ui/Modal';
import { QuotationStatusBadge, VerificationBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { interpolate } from '../i18n/translations';
import { getMandalLabel, getServiceLabel } from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';
import type { Quotation } from '../types';

type QuoteActionModal = {
  type: 'accept' | 'reject' | 'changes';
  quote: Quotation;
} | null;

type QuoteFilter = 'all' | 'verified' | 'full_scope';

export const QuotationsPage: React.FC = () => {
  const { t, lang } = useLang();
  const { isDemoMode, switchDemoRole } = useAuth();
  const {
    events,
    quotations,
    loading,
    error,
    refresh,
    getVendorById,
    acceptQuotation,
    rejectQuotation,
    requestQuoteChanges,
  } = useData();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const nonDraftEvents = useMemo(
    () => events.filter((e) => e.status !== 'draft'),
    [events]
  );

  const selectedEventId = params.get('event');
  const selectedEvent = useMemo(() => {
    if (nonDraftEvents.length === 0) return undefined;
    if (selectedEventId) {
      const match = nonDraftEvents.find((e) => e.id === selectedEventId);
      if (match) return match;
    }
    return nonDraftEvents[0];
  }, [nonDraftEvents, selectedEventId]);

  const [quoteFilter, setQuoteFilter] = useState<QuoteFilter>('all');

  const allEventQuotes = useMemo(() => {
    if (!selectedEvent) return [];
    return quotations
      .filter((q) => q.eventId === selectedEvent.id)
      .sort((a, b) => a.totalPrice - b.totalPrice);
  }, [quotations, selectedEvent]);

  const eventQuotes = useMemo(() => {
    if (!selectedEvent) return [];
    return allEventQuotes.filter((q) => {
      if (quoteFilter === 'verified') {
        return getVendorById(q.vendorId)?.verificationStatus === 'verified';
      }
      if (quoteFilter === 'full_scope') {
        return selectedEvent.selectedServices.every((s) => q.includedServices.includes(s));
      }
      return true;
    });
  }, [allEventQuotes, getVendorById, quoteFilter, selectedEvent]);

  const lowestPrice = useMemo(
    () => (allEventQuotes.length > 0 ? Math.min(...allEventQuotes.map((q) => q.totalPrice)) : 0),
    [allEventQuotes]
  );

  const [actionModal, setActionModal] = useState<QuoteActionModal>(null);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isExpired = (validUntil: string) => {
    const end = new Date(`${validUntil}T23:59:59`).getTime();
    return !Number.isNaN(end) && end < Date.now();
  };

  const openAction = (type: 'accept' | 'reject' | 'changes', quote: Quotation) => {
    setFeedback('');
    setActionModal({ type, quote });
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    setSubmitting(true);
    try {
      if (actionModal.type === 'accept') {
        await acceptQuotation(actionModal.quote.id);
        setToast(t.quotes.toastAccepted);
      } else if (actionModal.type === 'reject') {
        await rejectQuotation(actionModal.quote.id, feedback.trim() || undefined);
        setToast(t.quotes.toastRejected);
      } else {
        if (!feedback.trim()) return;
        await requestQuoteChanges(actionModal.quote.id, feedback.trim());
        setToast(t.quotes.toastChanges);
      }
      setActionModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJumpToVendor = () => {
    if (isDemoMode) switchDemoRole('vendor');
    navigate('/vendor');
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  const activeVendorForModal = actionModal ? getVendorById(actionModal.quote.vendorId) : undefined;
  const activeVendorName = activeVendorForModal
    ? lang === 'te'
      ? activeVendorForModal.businessNameTe
      : activeVendorForModal.businessName
    : 'Vendor';

  return (
    <div>
      <ExecutivePageHeader
        title={t.quotes.pageTitle}
        subtitle={t.quotes.pageSubtitle}
        className="mb-6"
        actions={
          nonDraftEvents.length > 0 ? (
            <div className="w-full sm:w-64">
              <label
                htmlFor="quote-event-select"
                className="block text-[10px] font-bold uppercase tracking-wider text-turmeric/95 mb-1"
              >
                {t.quotes.selectEventLabel}
              </label>
              <select
                id="quote-event-select"
                value={selectedEvent?.id || ''}
                onChange={(e) => {
                  setToast(null);
                  setParams({ event: e.target.value });
                }}
                className="w-full rounded-lg border border-white/25 bg-canvas px-3 py-2 text-sm font-medium text-ink shadow-sm"
              >
                {nonDraftEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          ) : undefined
        }
      />

      {toast && (
        <div
          role="status"
          className="mb-6 border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {selectedEvent && (
              <Link
                to={`/events?event=${encodeURIComponent(selectedEvent.id)}`}
                className="text-xs font-bold underline"
              >
                {t.nav.myEvents}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs underline cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      {!selectedEvent ? (
        <EmptyState
          title={t.quotes.emptyNoEventsTitle}
          body={t.quotes.emptyNoEventsBody}
          action={
            <Link
              to="/book"
              className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold text-ink"
            >
              {t.eventDetails.newEventBtn}
            </Link>
          }
        />
      ) : (
        <>
          {/* Calm summary strip (planned budget vs lowest quote + Print button) */}
          <div className="mb-4 pb-4 border-b border-hairline flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-ink-subtle font-semibold">
                  {t.quotes.plannedBudgetLabel}
                </p>
                <p className="font-heading text-xl font-bold text-ink tabular-nums">
                  {formatINR(selectedEvent.totalPlannedBudget)}
                </p>
              </div>
              {allEventQuotes.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-ink-subtle font-semibold">
                    {t.quotes.lowestQuoteLabel}
                  </p>
                  <p className="font-heading text-xl font-bold text-mango tabular-nums">
                    {formatINR(lowestPrice)}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs text-ink-subtle hidden sm:block">{t.quotes.comparisonLegend}</p>
              {allEventQuotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-3 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                  <span>{lang === 'te' ? 'ప్రింట్ / PDF సేవ్' : 'Print / Save PDF'}</span>
                </button>
              )}
            </div>
          </div>

          {allEventQuotes.length > 1 && (
            <div className="no-print mb-5 flex flex-wrap items-center gap-2" role="group" aria-label={lang === 'te' ? 'కొటేషన్ ఫిల్టర్లు' : 'Filter quotations'}>
              {(
                [
                  { id: 'all', label: lang === 'te' ? `అన్నీ (${allEventQuotes.length})` : `All quotes (${allEventQuotes.length})` },
                  { id: 'verified', label: lang === 'te' ? 'ధృవీకరించినవి మాత్రమే' : 'Verified vendors' },
                  { id: 'full_scope', label: lang === 'te' ? 'అన్ని సేవలు ఉన్నవి' : 'All services included' },
                ] as const
              ).map((chip) => {
                const active = quoteFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setQuoteFilter(chip.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'toran-nav-active border-transparent'
                        : 'bg-canvas border-hairline-strong text-ink-muted hover:text-ink hover:bg-warm-band'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          )}

          {allEventQuotes.length > 0 && (
            <div className="hidden print:block mb-4 pb-3 border-b border-ink">
              <h2 className="font-heading text-xl font-bold text-ink">{selectedEvent.title}</h2>
              <p className="text-xs text-ink-muted">
                {selectedEvent.referenceCode} · {formatDate(selectedEvent.eventDate, lang)} ·{' '}
                {getMandalLabel(selectedEvent.mandal, lang)} · {selectedEvent.guestCount}{' '}
                {lang === 'te' ? 'అతిథులు' : 'guests'}
              </p>
            </div>
          )}

          {allEventQuotes.length === 0 ? (
            <EmptyState
              icon={<Store className="w-5 h-5" aria-hidden="true" />}
              title={t.quotes.emptyNoQuotesTitle}
              body={t.quotes.emptyNoQuotesBody}
              action={
                <button
                  type="button"
                  onClick={handleJumpToVendor}
                  className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold text-ink transition-colors cursor-pointer"
                >
                  <Store className="w-4 h-4" aria-hidden="true" />
                  <span>{t.quotes.openVendorViewBtn}</span>
                </button>
              }
            />
          ) : eventQuotes.length === 0 ? (
            <EmptyState
              title={lang === 'te' ? 'ఈ ఫిల్టర్‌కు కొటేషన్లు లేవు' : 'No quotes match this filter'}
              body={
                lang === 'te'
                  ? 'అన్ని కొటేషన్లను చూసేందుకు ఫిల్టర్ మార్చండి.'
                  : 'Tap "Show all quotes" to see every quote for this event.'
              }
              action={
                <button
                  type="button"
                  onClick={() => setQuoteFilter('all')}
                  className="rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-4 py-2 text-sm font-semibold text-ink cursor-pointer"
                >
                  {lang === 'te' ? 'అన్నీ చూపించు' : 'Show all quotes'}
                </button>
              }
            />
          ) : (
            <>
              {/* DESKTOP: Side-by-side comparison sheet (table-like, open hairlines) */}
              <div className="hidden md:block overflow-x-auto -mx-2 px-2">
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-ink/80 align-top">
                      <th className="w-44 py-4 pr-4 font-heading text-xs uppercase tracking-wider text-ink-subtle align-bottom">
                        {t.quotes.rows.vendor}
                      </th>
                      {eventQuotes.map((q) => {
                        const vendor = getVendorById(q.vendorId);
                        const isLowest = q.totalPrice === lowestPrice && eventQuotes.length > 1;
                        const isAccepted = q.status === 'accepted';
                        return (
                          <th
                            key={q.id}
                            className={`px-4 py-4 min-w-[230px] border-l border-hairline ${
                              isAccepted ? 'bg-mango-soft/45' : isLowest ? 'bg-turmeric-soft/40' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                              {isLowest && !isAccepted && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-turmeric px-2 py-0.5 text-[11px] font-bold text-ink">
                                  <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                                  {t.quotes.bestPriceHint}
                                </span>
                              )}
                              {q.isSample && (
                                <span className="rounded bg-warm-band px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                                  {t.quotes.sampleQuoteNote}
                                </span>
                              )}
                            </div>
                            <p className="font-heading text-base font-bold text-ink leading-snug">
                              {vendor
                                ? lang === 'te'
                                  ? vendor.businessNameTe
                                  : vendor.businessName
                                : 'Vendor'}
                            </p>
                            {vendor && (
                              <p className="mt-1 text-xs font-normal text-ink-muted flex items-center gap-1">
                                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>
                                  {getMandalLabel(vendor.mandal, lang)} ·{' '}
                                  {interpolate(t.quotes.yearsExp, { n: vendor.yearsExperience })}
                                </span>
                              </p>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-hairline">
                    {/* Verification */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.verification}
                      </th>
                      {eventQuotes.map((q) => {
                        const vendor = getVendorById(q.vendorId);
                        return (
                          <td
                            key={q.id}
                            className={`px-4 py-3.5 border-l border-hairline align-top ${
                              q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                            }`}
                          >
                            <VerificationBadge status={vendor?.verificationStatus ?? 'pending'} />
                        {vendor && (
                          <span className="text-[11px] text-ink-muted">
                            ({vendor.docsVerified ? '✓' : '○'} {lang === 'te' ? 'పత్రాలు' : 'Docs'} ·{' '}
                            {vendor.fieldVerified ? '✓' : '○'} {lang === 'te' ? 'ఫీల్డ్' : 'Site visit'} ·{' '}
                            {vendor.adminEvaluated ? '✓' : '○'} {lang === 'te' ? 'సమీక్ష' : 'Team review'})
                          </span>
                        )}
                            {vendor && (
                              <div className="mt-2 space-y-1 text-[11px] text-ink-muted">
                                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                                  <span className={vendor.docsVerified ? 'text-mango font-medium' : 'text-ink-subtle'}>
                                    {vendor.docsVerified ? '✓' : '○'} {lang === 'te' ? 'పత్రాలు' : 'Docs'}
                                  </span>
                                  <span className={vendor.fieldVerified ? 'text-mango font-medium' : 'text-ink-subtle'}>
                                    {vendor.fieldVerified ? '✓' : '○'} {lang === 'te' ? 'ఫీల్డ్' : 'Site visit'}
                                  </span>
                                  <span className={vendor.adminEvaluated ? 'text-mango font-medium' : 'text-ink-subtle'}>
                                    {vendor.adminEvaluated ? '✓' : '○'} {lang === 'te' ? 'సమీక్ష' : 'Team review'}
                                  </span>
                                </div>
                                {(vendor.serviceRadiusKm || vendor.maxGuestCapacity) && (
                                  <p className="text-ink-subtle">
                                    {vendor.serviceRadiusKm ? `Up to ${vendor.serviceRadiusKm} km` : ''}
                                    {vendor.serviceRadiusKm && vendor.maxGuestCapacity ? ' · ' : ''}
                                    {vendor.maxGuestCapacity
                                      ? `${lang === 'te' ? 'గరిష్టం' : 'Max'} ${vendor.maxGuestCapacity}`
                                      : ''}
                                  </p>
                                )}
                                {vendor.availabilityStatus && (
                                  <p className="text-ink-subtle capitalize">
                                    {lang === 'te' ? 'లభ్యత:' : 'Availability:'} {vendor.availabilityStatus}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Total Price */}
                    <tr>
                      <th className="py-4 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.totalPrice}
                      </th>
                      {eventQuotes.map((q) => {
                        const delta = q.totalPrice - selectedEvent.totalPlannedBudget;
                        const over = delta > 0;
                        return (
                          <td
                            key={q.id}
                            className={`px-4 py-4 border-l border-hairline align-top ${
                              q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                            }`}
                          >
                            <p className="font-heading text-2xl font-bold text-ink tabular-nums">
                              {formatINR(q.totalPrice)}
                            </p>
                            <p
                              className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${
                                over ? 'text-kumkum' : 'text-mango'
                              }`}
                            >
                              {over ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>
                                {over
                                  ? interpolate(t.quotes.overBudgetBadge, { amount: formatINR(delta) })
                                  : interpolate(t.quotes.withinBudgetBadge, {
                                      amount: formatINR(Math.abs(delta)),
                                    })}
                              </span>
                            </p>
                          </td>
                        );
                      })}
                    </tr>

                    {/* Included Services Matrix */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.scope}
                      </th>
                      {eventQuotes.map((q) => {
                        const covered = selectedEvent.selectedServices.filter((s) =>
                          q.includedServices.includes(s)
                        ).length;
                        const totalReq = selectedEvent.selectedServices.length;
                        const allCovered = covered === totalReq;
                        return (
                          <td
                            key={q.id}
                            className={`px-4 py-3.5 border-l border-hairline align-top ${
                              q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                            }`}
                          >
                            <p
                              className={`text-xs font-semibold mb-2 ${
                                allCovered ? 'text-mango' : 'text-kumkum'
                              }`}
                            >
                              {allCovered
                                ? interpolate(t.quotes.fullScopeBadge, { total: totalReq })
                                : interpolate(t.quotes.partialScopeBadge, {
                                    covered,
                                    total: totalReq,
                                  })}
                            </p>
                            <ul className="space-y-1.5 text-xs">
                              {selectedEvent.selectedServices.map((svc) => {
                                const inc = q.includedServices.includes(svc);
                                const item = q.lineItems.find((li) => li.serviceId === svc);
                                return (
                                  <li key={svc} className="flex items-start justify-between gap-2">
                                    <span
                                      className={`inline-flex items-start gap-1.5 ${
                                        inc ? 'text-ink' : 'text-ink-subtle'
                                      }`}
                                    >
                                      {inc ? (
                                        <Check
                                          className="w-3.5 h-3.5 text-mango shrink-0 mt-0.5"
                                          aria-label={t.quotes.includedWord}
                                        />
                                      ) : (
                                        <Minus
                                          className="w-3.5 h-3.5 text-kumkum shrink-0 mt-0.5"
                                          aria-label={t.quotes.notIncludedWord}
                                        />
                                      )}
                                      <span>{getServiceLabel(svc, lang)}</span>
                                    </span>
                                    {item && (() => {
                                      const planned = selectedEvent.serviceBudgets[svc] || 0;
                                      const svcDelta = planned > 0 ? item.amount - planned : 0;
                                      return (
                                        <span className="text-right shrink-0">
                                          <span className="tabular-nums font-medium text-ink block">
                                            {formatINR(item.amount)}
                                          </span>
                                          {planned > 0 && svcDelta !== 0 && (
                                            <span
                                              className={`tabular-nums text-[10px] font-semibold ${
                                                svcDelta > 0 ? 'text-kumkum' : 'text-mango'
                                              }`}
                                            >
                                              {svcDelta > 0 ? `+${formatINR(svcDelta)}` : `-${formatINR(Math.abs(svcDelta))}`}
                                            </span>
                                          )}
                                        </span>
                                      );
                                    })()}
                                  </li>
                                );
                              })}
                            </ul>
                          </td>
                        );
                      })}
                    </tr>

                    {/* Terms */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.terms}
                      </th>
                      {eventQuotes.map((q) => (
                        <td
                          key={q.id}
                          className={`px-4 py-3.5 border-l border-hairline text-xs text-ink-muted leading-relaxed align-top ${
                            q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                          }`}
                        >
                          {q.terms}
                        </td>
                      ))}
                    </tr>

                    {/* Validity */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.validity}
                      </th>
                      {eventQuotes.map((q) => {
                        const exp = isExpired(q.validUntil);
                        return (
                          <td
                            key={q.id}
                            className={`px-4 py-3.5 border-l border-hairline text-xs align-top ${
                              q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                            }`}
                          >
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                exp ? 'text-kumkum' : 'text-ink'
                              }`}
                            >
                              <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              {formatDate(q.validUntil, lang)}
                              {exp && ` (${t.quotes.expiredBadge})`}
                            </span>
                          </td>
                        );
                      })}
                    </tr>

                    {/* Notes */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.notes}
                      </th>
                      {eventQuotes.map((q) => (
                        <td
                          key={q.id}
                          className={`px-4 py-3.5 border-l border-hairline text-xs text-ink-muted align-top ${
                            q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                          }`}
                        >
                          <p>{q.notes || '—'}</p>
                          {q.customerFeedback && (
                            <p className="mt-2 rounded bg-marigold-soft px-2 py-1 text-ink">
                              <strong>{t.quotes.yourFeedbackLabel}:</strong> {q.customerFeedback}
                            </p>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Status */}
                    <tr>
                      <th className="py-3.5 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.status}
                      </th>
                      {eventQuotes.map((q) => (
                        <td
                          key={q.id}
                          className={`px-4 py-3.5 border-l border-hairline align-top ${
                            q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                          }`}
                        >
                          <QuotationStatusBadge status={q.status} />
                        </td>
                      ))}
                    </tr>

                    {/* Actions */}
                    <tr>
                      <th className="py-4 pr-4 font-medium text-ink-muted align-top">
                        {t.quotes.rows.actions}
                      </th>
                      {eventQuotes.map((q) => (
                        <td
                          key={q.id}
                          className={`px-4 py-4 border-l border-hairline align-top ${
                            q.status === 'accepted' ? 'bg-mango-soft/25' : ''
                          }`}
                        >
                          {q.status === 'accepted' ? (
                            <p className="text-xs font-semibold text-mango inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              {t.status.accepted}
                            </p>
                          ) : q.status === 'rejected' ? (
                            <p className="text-xs text-ink-subtle">{t.status.rejected}</p>
                          ) : (
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() => openAction('accept', q)}
                                className="w-full rounded-md toran-btn-primary px-3 py-2 text-xs font-heading font-bold text-ink transition-colors cursor-pointer"
                              >
                                {t.quotes.acceptBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => openAction('changes', q)}
                                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-3 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                              >
                                <MessageSquareMore className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.quotes.requestChangesBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openAction('reject', q)}
                                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-kumkum hover:bg-kumkum-soft transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.quotes.rejectBtn}</span>
                              </button>
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* MOBILE: Calm stacked comparison sheets */}
              <div className="md:hidden space-y-6">
                {eventQuotes.map((q) => {
                  const vendor = getVendorById(q.vendorId);
                  const delta = q.totalPrice - selectedEvent.totalPlannedBudget;
                  const over = delta > 0;
                  const isLowest = q.totalPrice === lowestPrice && eventQuotes.length > 1;
                  const covered = selectedEvent.selectedServices.filter((s) =>
                    q.includedServices.includes(s)
                  ).length;

                  return (
                    <article
                      key={q.id}
                      className={`border-t-4 pt-4 pb-5 border-b border-hairline ${
                        q.status === 'accepted'
                          ? 'border-t-mango bg-mango-soft/25 px-3 rounded-b-lg'
                          : isLowest
                            ? 'border-t-marigold bg-turmeric-soft/25 px-3 rounded-b-lg'
                            : 'border-t-hairline-strong'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-heading text-lg font-bold text-ink">
                            {vendor
                              ? lang === 'te'
                                ? vendor.businessNameTe
                                : vendor.businessName
                              : 'Vendor'}
                          </h2>
                          {vendor && (
                            <p className="text-xs text-ink-muted mt-0.5">
                              {getMandalLabel(vendor.mandal, lang)} ·{' '}
                              {interpolate(t.quotes.yearsExp, { n: vendor.yearsExperience })}
                            </p>
                          )}
                        </div>
                        <QuotationStatusBadge status={q.status} />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <VerificationBadge status={vendor?.verificationStatus ?? 'pending'} />
                        {vendor && (
                          <span className="text-[11px] text-ink-muted">
                            ({vendor.docsVerified ? '✓' : '○'} {lang === 'te' ? 'పత్రాలు' : 'Docs'} ·{' '}
                            {vendor.fieldVerified ? '✓' : '○'} {lang === 'te' ? 'ఫీల్డ్' : 'Site visit'} ·{' '}
                            {vendor.adminEvaluated ? '✓' : '○'} {lang === 'te' ? 'సమీక్ష' : 'Team review'})
                          </span>
                        )}
                        {isLowest && q.status !== 'accepted' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-turmeric px-2 py-0.5 text-[11px] font-bold text-ink">
                            <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                            {t.quotes.bestPriceHint}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 pb-3 border-b border-hairline flex items-baseline justify-between gap-3">
                        <span className="font-heading text-2xl font-bold text-ink tabular-nums">
                          {formatINR(q.totalPrice)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            over ? 'text-kumkum' : 'text-mango'
                          }`}
                        >
                          {over ? (
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {over
                            ? interpolate(t.quotes.overBudgetBadge, { amount: formatINR(delta) })
                            : interpolate(t.quotes.withinBudgetBadge, {
                                amount: formatINR(Math.abs(delta)),
                              })}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 text-xs">
                        <p className="font-semibold text-ink">
                          {interpolate(t.quotes.partialScopeBadge, {
                            covered,
                            total: selectedEvent.selectedServices.length,
                          })}
                        </p>
                        <ul className="space-y-1">
                          {selectedEvent.selectedServices.map((svc) => {
                            const inc = q.includedServices.includes(svc);
                            const item = q.lineItems.find((li) => li.serviceId === svc);
                            return (
                              <li key={svc} className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 ${
                                    inc ? 'text-ink' : 'text-ink-subtle line-through'
                                  }`}
                                >
                                  {inc ? (
                                    <Check className="w-3.5 h-3.5 text-mango" aria-hidden="true" />
                                  ) : (
                                    <Minus className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                                  )}
                                  {getServiceLabel(svc, lang)}
                                </span>
                                {item && (
                                  <span className="tabular-nums font-medium">
                                    {formatINR(item.amount)}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>

                        <p className="pt-2 text-ink-muted leading-relaxed">
                          <strong className="text-ink">{t.quotes.rows.terms}:</strong> {q.terms}
                        </p>
                        <p className="text-ink">
                          <strong>{t.quotes.rows.validity}:</strong>{' '}
                          {formatDate(q.validUntil, lang)}
                        </p>
                        {q.customerFeedback && (
                          <p className="rounded bg-marigold-soft px-2.5 py-1.5 text-ink">
                            <strong>{t.quotes.yourFeedbackLabel}:</strong> {q.customerFeedback}
                          </p>
                        )}
                      </div>

                      {q.status !== 'accepted' && q.status !== 'rejected' && (
                        <div className="mt-4 flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => openAction('accept', q)}
                            className="w-full rounded-md toran-btn-primary py-2.5 text-sm font-heading font-bold cursor-pointer"
                          >
                            {t.quotes.acceptBtn}
                          </button>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => openAction('changes', q)}
                              className="rounded-md border border-hairline-strong bg-canvas py-2 text-xs font-semibold text-ink cursor-pointer"
                            >
                              {t.quotes.requestChangesBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => openAction('reject', q)}
                              className="rounded-md border border-kumkum/40 bg-canvas py-2 text-xs font-semibold text-kumkum cursor-pointer"
                            >
                              {t.quotes.rejectBtn}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* Accept / Request Changes / Reject Modal */}
      <Modal
        open={actionModal !== null}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.type === 'accept'
            ? t.quotes.confirmAcceptTitle
            : actionModal?.type === 'reject'
              ? t.quotes.rejectTitle
              : interpolate(t.quotes.changesTitle, { vendor: activeVendorName })
        }
      >
        {actionModal && (
          <form onSubmit={handleConfirmAction} className="space-y-4">
            <p className="text-sm text-ink-muted leading-relaxed">
              {actionModal.type === 'accept'
                ? interpolate(t.quotes.confirmAcceptBody, {
                    vendor: activeVendorName,
                    amount: formatINR(actionModal.quote.totalPrice),
                  })
                : actionModal.type === 'reject'
                  ? t.quotes.rejectBody
                  : t.quotes.changesBody}
            </p>

            {actionModal.type !== 'accept' && (
              <div>
                <label
                  htmlFor="quote-feedback"
                  className="block text-sm font-semibold text-ink mb-1"
                >
                  {t.quotes.feedbackLabel}
                  {actionModal.type === 'changes' ? ' *' : ''}
                </label>
                <textarea
                  id="quote-feedback"
                  rows={3}
                  required={actionModal.type === 'changes'}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder={t.quotes.feedbackPlaceholder}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-md border border-hairline-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-warm-band cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-md px-4 py-2 text-sm font-heading font-bold cursor-pointer disabled:opacity-60 ${
                  actionModal.type === 'reject'
                    ? 'bg-kumkum text-canvas'
                    : 'toran-btn-primary'
                }`}
              >
                {actionModal.type === 'accept'
                  ? t.quotes.confirmBtn
                  : actionModal.type === 'reject'
                    ? t.quotes.confirmRejectBtn
                    : t.quotes.sendChangesBtn}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
