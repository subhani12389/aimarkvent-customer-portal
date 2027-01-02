import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Info,
  MapPin,
  MessageSquarePlus,
  Users,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { GarlandTimeline } from '../components/ui/GarlandTimeline';
import { Modal } from '../components/ui/Modal';
import {
  ChangeRequestBadge,
  EventStatusBadge,
  VerificationBadge,
} from '../components/ui/StatusBadge';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { interpolate } from '../i18n/translations';
import { getEventTypeLabel, getMandalLabel, getServiceLabel } from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';
import type { ChangeRequestType } from '../types';

export const MyEventDetailsPage: React.FC = () => {
  const { t, lang } = useLang();
  const { events, quotations, changeRequests, documents, permissions, loading, error, refresh, submitChangeRequest, getVendorById } =
    useData();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedIdParam = params.get('event');
  const noticeParam = params.get('notice');

  const selectedEvent = useMemo(() => {
    if (events.length === 0) return undefined;
    if (selectedIdParam) {
      const match = events.find((e) => e.id === selectedIdParam);
      if (match) return match;
    }
    return events[0];
  }, [events, selectedIdParam]);

  const [modalType, setModalType] = useState<ChangeRequestType | null>(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(
    noticeParam === 'draft'
      ? t.book.draftSavedMsg
      : noticeParam === 'submitted'
        ? t.book.submittedMsg
        : null
  );

  const eventQuotes = useMemo(
    () => (selectedEvent ? quotations.filter((q) => q.eventId === selectedEvent.id) : []),
    [quotations, selectedEvent]
  );

  const acceptedQuote = useMemo(
    () => eventQuotes.find((q) => q.status === 'accepted'),
    [eventQuotes]
  );

  const acceptedVendor = acceptedQuote ? getVendorById(acceptedQuote.vendorId) : undefined;

  const eventChanges = useMemo(
    () => (selectedEvent ? changeRequests.filter((c) => c.eventId === selectedEvent.id) : []),
    [changeRequests, selectedEvent]
  );

  const handleOpenModal = (type: ChangeRequestType) => {
    setReason('');
    setDetails('');
    setModalType(type);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !modalType || !reason.trim()) return;
    setSubmitting(true);
    try {
      await submitChangeRequest(selectedEvent.id, modalType, reason.trim(), details.trim() || undefined);
      setModalType(null);
      setToast(t.eventDetails.requestSentToast);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div>
      {/* Header row */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <BrandLogo variant="watermark" className="mb-2" />
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
            {t.eventDetails.pageTitle}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-ink-muted">{t.eventDetails.pageSubtitle}</p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-4 py-2.5 text-sm font-heading font-bold text-ink transition-colors shrink-0"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>{t.eventDetails.newEventBtn}</span>
        </Link>
      </header>
      <div className="toran-divider mb-6 w-28" aria-hidden="true" />

      {toast && (
        <div
          role="status"
          className="mb-6 border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline font-semibold cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      )}

      {!selectedEvent ? (
        <EmptyState
          title={t.eventDetails.emptyTitle}
          body={t.eventDetails.emptyBody}
          action={
            <Link
              to="/book"
              className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold text-ink transition-colors"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>{t.eventDetails.newEventBtn}</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Calm Event Switcher (tabs/strip — avoids boxed cards) */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle mb-2">
              {t.eventDetails.yourEventsLabel} ({events.length})
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-hairline">
              {events.map((ev) => {
                const active = ev.id === selectedEvent.id;
                const count = quotations.filter((q) => q.eventId === ev.id).length;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setToast(null);
                      setParams({ event: ev.id });
                    }}
                    className={`shrink-0 text-left rounded-lg px-3.5 py-2.5 border transition-colors cursor-pointer min-w-[200px] ${
                      active
                        ? 'bg-warm-band border-marigold text-ink'
                        : 'bg-canvas border-hairline text-ink-muted hover:border-hairline-strong hover:text-ink'
                    }`}
                  >
                    <p className="font-heading text-sm font-semibold truncate text-ink">
                      {ev.title}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      <span className="text-ink-subtle">{formatDate(ev.eventDate, lang)}</span>
                      <span className={count > 0 ? 'font-semibold text-mango' : 'text-ink-subtle'}>
                        {count > 0
                          ? interpolate(t.eventDetails.quotesCount, { count })
                          : t.eventDetails.noQuotesYetCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Event Title Bar */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-hairline">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-heading text-2xl font-bold text-ink">
                  {selectedEvent.title}
                </h2>
                <EventStatusBadge status={selectedEvent.status} />
                {selectedEvent.isSample && (
                  <span className="rounded bg-warm-band border border-hairline px-2 py-0.5 text-xs font-medium text-ink-muted">
                    {t.eventDetails.sampleEventNote}
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-mango" aria-hidden="true" />
                  {formatDate(selectedEvent.eventDate, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-mango" aria-hidden="true" />
                  {selectedEvent.locality}, {getMandalLabel(selectedEvent.mandal, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="w-4 h-4 text-mango" aria-hidden="true" />
                  {selectedEvent.guestCount}
                </span>
                <span className="text-xs font-mono text-ink-subtle">
                  {t.eventDetails.referenceLabel}: {selectedEvent.referenceCode}
                </span>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-wider text-ink-subtle font-semibold">
                {t.eventDetails.budgetLabel}
              </p>
              <p className="font-heading text-2xl font-bold text-ink tabular-nums">
                {formatINR(selectedEvent.totalPlannedBudget)}
              </p>
            </div>
          </div>

          {/* ★ SIGNATURE ELEMENT: The Garland Status Timeline */}
          <div className="toran-garland-wash border-y border-marigold/30 px-3 sm:px-6 rounded-xl">
            <GarlandTimeline status={selectedEvent.status} />
          </div>

          {/* Next Step Callout + Primary Contextual Action */}
          <div className="border-l-4 border-mango bg-mango-soft/55 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="font-heading text-sm font-bold text-mango uppercase tracking-wide">
                {t.eventDetails.nextStepHeading}
              </p>
              <p className="text-sm text-ink leading-relaxed">
                {t.eventDetails.nextSteps[selectedEvent.status]}
              </p>
            </div>

            <div className="shrink-0 flex flex-wrap gap-2.5">
              {selectedEvent.status === 'draft' ? (
                <button
                  type="button"
                  onClick={() => navigate(`/book?edit=${encodeURIComponent(selectedEvent.id)}`)}
                  className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-4 py-2.5 text-sm font-heading font-bold text-ink transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.eventDetails.editDraftBtn}</span>
                </button>
              ) : (
                <Link
                  to={`/quotations?event=${encodeURIComponent(selectedEvent.id)}`}
                  className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-4 py-2.5 text-sm font-heading font-bold text-ink transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t.eventDetails.compareQuotesBtn}
                    {eventQuotes.length > 0 ? ` (${eventQuotes.length})` : ''}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Accepted quotation highlight if confirmed */}
          {acceptedQuote && acceptedVendor && (
            <section className="border-y border-mango/40 bg-mango-soft/40 py-4 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-mango">
                  {t.eventDetails.acceptedVendorLabel}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <p className="font-heading text-lg font-bold text-ink">
                    {lang === 'te' ? acceptedVendor.businessNameTe : acceptedVendor.businessName}
                  </p>
                  <VerificationBadge status={acceptedVendor.verificationStatus} />
                </div>
                <p className="mt-1 text-xs text-ink-muted">{t.eventDetails.noOnlinePaymentNote}</p>
              </div>
              <p className="font-heading text-xl font-bold text-mango tabular-nums">
                {formatINR(acceptedQuote.totalPrice)}
              </p>
            </section>
          )}

          {/* Event Readiness Checklist (PDF §5.2 step 6 & §9.2) */}
          {selectedEvent.status !== 'draft' && selectedEvent.status !== 'cancelled' && (() => {
            const evDocs = documents.filter((d) => d.eventId === selectedEvent.id).length;
            const evPerms = permissions.filter((p) => p.eventId === selectedEvent.id);
            const evPermDone =
              evPerms.length > 0 &&
              evPerms.every((p) => p.status === 'approved' || p.status === 'submitted');
            const evPermAlert = evPerms.some((p) => p.status === 'clarification_needed');
            const checks = [
              {
                done: true,
                label: lang === 'te' ? 'అవసరాలు సమర్పించబడ్డాయి' : 'Requirements submitted',
                to: '/events',
              },
              {
                done: Boolean(acceptedQuote),
                label: lang === 'te' ? 'కొటేషన్ ఆమోదించబడింది' : 'Quotation confirmed',
                to: `/quotations?event=${encodeURIComponent(selectedEvent.id)}`,
              },
              {
                done: evDocs > 0,
                label:
                  lang === 'te'
                    ? `డాక్యుమెంట్లు (${evDocs})`
                    : `Documents uploaded (${evDocs})`,
                to: '/documents',
              },
              {
                done: evPermDone,
                warn: evPermAlert,
                label:
                  lang === 'te'
                    ? `అనుమతులు (${evPerms.length} ప్రాథమికం)`
                    : `Permissions (${evPerms.length} preliminary)`,
                to: '/permissions',
              },
            ];
            return (
              <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {checks.map((ck) => (
                  <Link
                    key={ck.label}
                    to={ck.to}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-semibold flex items-center gap-2 transition-colors ${
                      ck.warn
                        ? 'border-kumkum/50 bg-kumkum-soft/60 text-kumkum'
                        : ck.done
                          ? 'border-mango/40 bg-mango-soft/55 text-mango'
                          : 'border-hairline bg-canvas text-ink-muted hover:bg-warm-band/60'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        ck.warn
                          ? 'text-kumkum'
                          : ck.done
                            ? 'text-mango'
                            : 'text-hairline-strong'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{ck.label}</span>
                  </Link>
                ))}
              </section>
            );
          })()}

          {/* Event Summary Details (calm hairline ledger) */}
          <section className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <h3 className="font-heading text-lg font-semibold text-ink mb-3">
                {t.eventDetails.summaryHeading}
              </h3>
              <dl className="divide-y divide-hairline border-y border-hairline text-sm">
                <div className="py-3 grid sm:grid-cols-3 gap-1">
                  <dt className="text-ink-muted font-medium">{t.book.eventTypeLabel}</dt>
                  <dd className="sm:col-span-2 text-ink font-medium">
                    {getEventTypeLabel(selectedEvent.eventType, lang)}
                  </dd>
                </div>
                <div className="py-3 grid sm:grid-cols-3 gap-1">
                  <dt className="text-ink-muted font-medium">{t.eventDetails.settingLabel}</dt>
                  <dd className="sm:col-span-2 text-ink">
                    {selectedEvent.venueSetting === 'indoor'
                      ? t.book.indoor
                      : selectedEvent.venueSetting === 'outdoor'
                        ? t.book.outdoor
                        : t.book.both}
                    {selectedEvent.venueName ? ` — ${selectedEvent.venueName}` : ''}
                  </dd>
                </div>
                <div className="py-3 grid sm:grid-cols-3 gap-1">
                  <dt className="text-ink-muted font-medium">{t.eventDetails.servicesLabel}</dt>
                  <dd className="sm:col-span-2 flex flex-wrap gap-1.5">
                    {selectedEvent.selectedServices.map((svc) => (
                      <span
                        key={svc}
                        className="rounded-full bg-warm-band border border-hairline px-2.5 py-0.5 text-xs font-medium text-ink"
                      >
                        {getServiceLabel(svc, lang)}
                        {selectedEvent.serviceBudgets[svc]
                          ? ` · ${formatINR(selectedEvent.serviceBudgets[svc])}`
                          : ''}
                      </span>
                    ))}
                  </dd>
                </div>
                {selectedEvent.notes && (
                  <div className="py-3 grid sm:grid-cols-3 gap-1">
                    <dt className="text-ink-muted font-medium">{t.eventDetails.notesLabel}</dt>
                    <dd className="sm:col-span-2 text-ink-muted whitespace-pre-line leading-relaxed">
                      {selectedEvent.notes}
                    </dd>
                  </div>
                )}
              </dl>

              <p className="mt-4 text-xs text-ink-subtle flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-mango" aria-hidden="true" />
                <span>{t.eventDetails.permissionNotePlaceholder}</span>
              </p>
            </div>

            {/* Right Actions & Requests History */}
            <aside className="space-y-5">
              {selectedEvent.status !== 'cancelled' && selectedEvent.status !== 'completed' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenModal('change')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-4 py-2.5 text-sm font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                    <span>{t.eventDetails.requestChangeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenModal('cancellation')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-kumkum/40 bg-canvas hover:bg-kumkum-soft px-4 py-2.5 text-sm font-semibold text-kumkum transition-colors cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{t.eventDetails.requestCancelBtn}</span>
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-hairline">
                <h4 className="font-heading text-sm font-semibold text-ink mb-2">
                  {t.eventDetails.requestsHistoryHeading}
                </h4>
                {eventChanges.length === 0 ? (
                  <p className="text-xs text-ink-subtle">{t.eventDetails.noRequestsNote}</p>
                ) : (
                  <ul className="divide-y divide-hairline">
                    {eventChanges.map((req) => (
                      <li key={req.id} className="py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase text-ink-muted">
                            {req.requestType === 'cancellation'
                              ? t.eventDetails.requestCancelBtn
                              : t.eventDetails.requestChangeBtn}
                          </span>
                          <ChangeRequestBadge status={req.status} />
                        </div>
                        <p className="text-sm font-medium text-ink">{req.reason}</p>
                        {req.details && <p className="text-xs text-ink-muted">{req.details}</p>}
                        <p className="text-[11px] text-ink-subtle">
                          {formatDate(req.createdAt, lang)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </section>
        </div>
      )}

      {/* Change / Cancellation Modal */}
      <Modal
        open={modalType !== null}
        onClose={() => setModalType(null)}
        title={
          modalType === 'cancellation'
            ? t.eventDetails.cancelModalTitle
            : t.eventDetails.changeModalTitle
        }
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4">
          <div>
            <label htmlFor="req-reason" className="block text-sm font-semibold text-ink mb-1">
              {t.eventDetails.reasonLabel} *
            </label>
            <input
              id="req-reason"
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t.eventDetails.reasonPlaceholder}
              className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="req-details" className="block text-sm font-semibold text-ink mb-1">
              {t.eventDetails.detailsLabel}
            </label>
            <textarea
              id="req-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t.eventDetails.detailsPlaceholder}
              className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="rounded-md border border-hairline-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-warm-band cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || !reason.trim()}
              className={`rounded-md px-4 py-2 text-sm font-heading font-bold cursor-pointer disabled:opacity-60 ${
                modalType === 'cancellation'
                  ? 'bg-kumkum text-canvas hover:opacity-90'
                  : 'toran-btn-primary'
              }`}
            >
              {t.eventDetails.submitRequestBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
