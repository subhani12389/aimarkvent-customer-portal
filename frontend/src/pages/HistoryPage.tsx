import React, { useMemo } from 'react';
import {
  Info,
  Printer,
  Repeat,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { EventStatusBadge, PaymentStatusBadge } from '../components/ui/StatusBadge';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getMandalLabel } from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';

export const HistoryPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';
  const navigate = useNavigate();
  const { events, payments, changeRequests, loading, error, refresh } = useData();

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
    [events]
  );

  const currentBookings = useMemo(
    () => sortedEvents.filter((e) => !['completed', 'cancelled'].includes(e.status)),
    [sortedEvents]
  );

  const pastBookings = useMemo(
    () => sortedEvents.filter((e) => ['completed', 'cancelled'].includes(e.status)),
    [sortedEvents]
  );

  const totalPaid = useMemo(
    () => payments.reduce((sum, p) => sum + p.paidAmount, 0),
    [payments]
  );

  const totalRefunded = useMemo(
    () => payments.reduce((sum, p) => sum + p.refundAmount, 0),
    [payments]
  );

  const handleRepeatBooking = (eventId: string) => {
    navigate(`/book?repeat=${encodeURIComponent(eventId)}`);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-8">
      <ExecutivePageHeader
        title={isTe ? 'బుకింగ్ చరిత్ర & చెల్లింపులు' : 'History & Bills'}
        subtitle={
          isTe
            ? 'ప్రస్తుత & గత బుకింగ్‌లు, ఇన్‌వాయిస్‌లు, రీఫండ్ స్థితి మరియు మళ్లీ బుకింగ్.'
            : 'Review current and past bookings, invoices, refund statuses, or repeat a previous event.'
        }
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center justify-center gap-2 rounded-lg bg-white/15 border border-white/30 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Printer className="w-4 h-4 text-turmeric" aria-hidden="true" />
            <span>{isTe ? 'స్టేట్‌మెంట్ ప్రింట్' : 'Print statement'}</span>
          </button>
        }
      />

      {/* Explicit no online payment notice */}
      <div className="border-l-4 border-turmeric bg-turmeric-soft px-4 py-3 text-sm text-ink flex items-start gap-3">
        <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>{isTe ? 'ఆన్‌లైన్ చెల్లింపులు ఇంకా ప్రారంభించబడలేదు:' : 'No online payment yet:'}</strong>{' '}
          {isTe
            ? 'చెల్లింపు మరియు రీఫండ్ నిబంధనలు ఖరారైన తర్వాత ఆన్‌లైన్ చెల్లింపులు చేర్చబడతాయి. ప్రస్తుతం ఆఫ్‌లైన్ రసీదుల రికార్డులు మాత్రమే కనిపిస్తాయి.'
            : 'Online payments will come later once payment and refund rules are ready. The bills below show direct cash, UPI, or bank payments only.'}
        </p>
      </div>

      {/* Summary strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-hairline py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {isTe ? 'ప్రస్తుత బుకింగ్‌లు' : 'Current'}
          </p>
          <p className="font-heading text-2xl font-bold text-ink tabular-nums mt-0.5">
            {currentBookings.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {isTe ? 'గత బుకింగ్‌లు' : 'Completed / Closed'}
          </p>
          <p className="font-heading text-2xl font-bold text-ink tabular-nums mt-0.5">
            {pastBookings.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {isTe ? 'నమోదైన చెల్లింపు' : 'Total paid'}
          </p>
          <p className="font-heading text-2xl font-bold text-mango tabular-nums mt-0.5">
            {formatINR(totalPaid)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {isTe ? 'రీఫండ్' : 'Refunded'}
          </p>
          <p className="font-heading text-2xl font-bold text-ink tabular-nums mt-0.5">
            {formatINR(totalRefunded)}
          </p>
        </div>
      </section>

      {/* Invoices & Payments ledger */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink">
          {isTe ? 'ఇన్‌వాయిస్‌లు & చెల్లింపు స్థితి' : 'Bills & payment status'}
        </h2>
        {payments.length === 0 ? (
          <p className="text-sm text-ink-muted border-y border-hairline py-4">
            {isTe ? 'ఇంకా ఇన్‌వాయిస్‌లు లేవు.' : 'No bills yet.'}
          </p>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto border-y border-hairline">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="py-3 pr-4 font-semibold">{isTe ? 'ఇన్‌వాయిస్' : 'Invoice'}</th>
                    <th className="py-3 pr-4 font-semibold">{isTe ? 'వివరణ' : 'For'}</th>
                    <th className="py-3 pr-4 font-semibold">{isTe ? 'తేదీ' : 'Date'}</th>
                    <th className="py-3 pr-4 font-semibold text-right">{isTe ? 'మొత్తం' : 'Total'}</th>
                    <th className="py-3 pr-4 font-semibold text-right">{isTe ? 'చెల్లించినది' : 'Paid'}</th>
                    <th className="py-3 font-semibold">{isTe ? 'స్థితి' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-ink whitespace-nowrap">
                        {pay.invoiceNumber}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="text-ink font-medium">{pay.description}</p>
                        <p className="text-[11px] text-ink-subtle">{pay.paymentMethodNote}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(pay.issuedDate, lang)}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatINR(pay.totalAmount)}
                      </td>
                      <td className="py-3.5 pr-4 text-right tabular-nums text-mango font-semibold whitespace-nowrap">
                        {formatINR(pay.paidAmount)}
                      </td>
                      <td className="py-3.5 whitespace-nowrap">
                        <PaymentStatusBadge status={pay.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {payments.map((pay) => (
                <article key={pay.id} className="surface-card rounded-xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">{pay.invoiceNumber}</span>
                    <PaymentStatusBadge status={pay.paymentStatus} />
                  </div>
                  <p className="text-sm font-medium text-ink">{pay.description}</p>
                  <p className="text-xs text-ink-subtle">{pay.paymentMethodNote}</p>
                  <div className="pt-2 border-t border-hairline flex items-center justify-between text-xs tabular-nums">
                    <span className="text-ink-muted">{formatDate(pay.issuedDate, lang)}</span>
                    <span>
                      <strong className="text-mango">{formatINR(pay.paidAmount)}</strong> / {formatINR(pay.totalAmount)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Bookings with Repeat Booking */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink">
          {isTe ? 'అన్ని బుకింగ్‌లు (మళ్లీ బుక్ చేయండి)' : 'All events & book again'}
        </h2>
        {sortedEvents.length === 0 ? (
          <EmptyState
            title={isTe ? 'బుకింగ్ చరిత్ర లేదు' : 'No events yet'}
            body={isTe ? 'మీ మొదటి ఈవెంట్‌ను బుక్ చేయండి.' : 'Book your first event to see it saved here.'}
          />
        ) : (
          <ul className="divide-y divide-hairline border-y border-hairline">
            {sortedEvents.map((ev) => {
              const cancelReq = changeRequests.find(
                (c) => c.eventId === ev.id && c.requestType === 'cancellation'
              );
              return (
                <li
                  key={ev.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/events?event=${encodeURIComponent(ev.id)}`}
                        className="font-heading text-base font-bold text-ink hover:text-kumkum"
                      >
                        {ev.title}
                      </Link>
                      <EventStatusBadge status={ev.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {ev.referenceCode} · {formatDate(ev.eventDate, lang)} ·{' '}
                      {getMandalLabel(ev.mandal, lang)} · {formatINR(ev.totalPlannedBudget)}
                    </p>
                    {cancelReq && (
                      <p className="mt-1 text-xs text-kumkum">
                        {isTe ? 'రద్దు కారణం:' : 'Cancellation reason:'} {cancelReq.reason}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => handleRepeatBooking(ev.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-3.5 py-2 text-xs font-semibold text-ink cursor-pointer"
                    >
                      <Repeat className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                      <span>{isTe ? 'మళ్లీ బుక్ చేయండి' : 'Book again'}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
