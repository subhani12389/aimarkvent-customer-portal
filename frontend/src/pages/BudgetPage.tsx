import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getServiceLabel } from '../lib/constants';
import { formatINR } from '../lib/format';

export const BudgetPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';
  const { events, quotations, getVendorById, loading, error, refresh } = useData();

  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('');

  const selectedEvent = useMemo(() => {
    if (events.length === 0) return undefined;
    return events.find((e) => e.id === selectedEventId) || events[0];
  }, [events, selectedEventId]);

  const eventQuotes = useMemo(() => {
    if (!selectedEvent) return [];
    return quotations.filter((q) => q.eventId === selectedEvent.id);
  }, [quotations, selectedEvent]);

  const activeQuote = useMemo(() => {
    if (eventQuotes.length === 0) return undefined;
    return (
      eventQuotes.find((q) => q.id === selectedQuoteId) ||
      eventQuotes.find((q) => q.status === 'accepted') ||
      eventQuotes[0]
    );
  }, [eventQuotes, selectedQuoteId]);

  const rows = useMemo(() => {
    if (!selectedEvent) return [];
    return selectedEvent.selectedServices.map((svcId) => {
      const planned = selectedEvent.serviceBudgets[svcId] || 0;
      const lineItem = activeQuote?.lineItems.find((li) => li.serviceId === svcId);
      const quoted = lineItem?.amount ?? 0;
      const included = Boolean(lineItem);
      const delta = included ? quoted - planned : 0;
      return {
        svcId,
        label: getServiceLabel(svcId, lang),
        planned,
        quoted,
        included,
        delta,
      };
    });
  }, [activeQuote, lang, selectedEvent]);

  const totalPlanned = selectedEvent?.totalPlannedBudget ?? 0;
  const totalQuoted = activeQuote?.totalPrice ?? 0;
  const totalDelta = activeQuote ? totalQuoted - totalPlanned : 0;
  const isOverBudget = activeQuote && totalDelta > 0;

  const maxBarValue = useMemo(() => {
    const nums = rows.flatMap((r) => [r.planned, r.quoted]);
    return Math.max(1000, ...nums);
  }, [rows]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <ExecutivePageHeader
        title={isTe ? 'సర్వీస్ బడ్జెట్' : 'Service Budget'}
        subtitle={
          isTe
            ? 'ప్రతి సేవకు మీరు వేసుకున్న అంచనా బడ్జెట్‌ను వెండర్ కొటేషన్లతో పోల్చి చూడండి.'
            : 'Compare your planned budget per service against vendor quotations and spot over-budget items early.'
        }
        actions={
          events.length > 0 ? (
            <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
              <div>
                <label
                  htmlFor="budget-event"
                  className="block text-[10px] font-bold uppercase tracking-wider text-turmeric/95 mb-1"
                >
                  {isTe ? 'ఈవెంట్' : 'Event'}
                </label>
                <select
                  id="budget-event"
                  value={selectedEvent?.id || ''}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value);
                    setSelectedQuoteId('');
                  }}
                  className="w-full sm:w-48 rounded-lg border border-white/25 bg-canvas px-3 py-2 text-sm font-medium text-ink shadow-sm"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              {eventQuotes.length > 0 && (
                <div>
                  <label
                    htmlFor="budget-quote"
                    className="block text-[10px] font-bold uppercase tracking-wider text-turmeric/95 mb-1"
                  >
                    {isTe ? 'కొటేషన్ పోలిక' : 'Compare quote'}
                  </label>
                  <select
                    id="budget-quote"
                    value={activeQuote?.id || ''}
                    onChange={(e) => setSelectedQuoteId(e.target.value)}
                    className="w-full sm:w-52 rounded-lg border border-white/25 bg-canvas px-3 py-2 text-sm font-medium text-ink shadow-sm"
                  >
                    {eventQuotes.map((q) => {
                      const v = getVendorById(q.vendorId);
                      const name = v ? (isTe ? v.businessNameTe : v.businessName) : 'Vendor';
                      return (
                        <option key={q.id} value={q.id}>
                          {name} ({formatINR(q.totalPrice)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          ) : undefined
        }
      />

      {!selectedEvent ? (
        <EmptyState
          title={isTe ? 'బడ్జెట్ చూడటానికి ఈవెంట్లు లేవు' : 'No events to budget yet'}
          body={
            isTe
              ? 'మీ మొదటి ఈవెంట్ వివరాలను నమోదు చేస్తే సేవల వారీ బడ్జెట్ ఇక్కడ కనిపిస్తుంది.'
              : 'Create an event enquiry first to track planned against quoted budgets per service.'
          }
          action={
            <Link
              to="/book"
              className="inline-flex items-center rounded-md toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold"
            >
              {isTe ? 'ఈవెంట్ బుక్ చేయండి' : 'Book an event'}
            </Link>
          }
        />
      ) : (
        <>
          {activeQuote ? (
            <div
              role={isOverBudget ? 'alert' : 'status'}
              className={`border-l-4 px-4 py-3.5 flex items-start gap-3 ${
                isOverBudget
                  ? 'border-kumkum bg-kumkum-soft text-kumkum'
                  : 'border-mango bg-mango-soft text-mango'
              }`}
            >
              {isOverBudget ? (
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-sm">
                <p className="font-heading font-bold">
                  {isOverBudget
                    ? isTe
                      ? `బడ్జెట్ కంటే ${formatINR(totalDelta)} ఎక్కువగా ఉంది`
                      : `Over budget by ${formatINR(totalDelta)}`
                    : isTe
                      ? `బడ్జెట్ లోపే ఉంది (${formatINR(Math.abs(totalDelta))} తక్కువ)`
                      : `Within budget (${formatINR(Math.abs(totalDelta))} below planned)`}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  {isTe
                    ? 'ఈ పోలిక మీరు ఎంచుకున్న వెండర్ కొటేషన్ ఆధారంగా చూపిస్తోంది.'
                    : 'Comparison uses the selected vendor quotation. Review unquoted services carefully.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="border-l-4 border-turmeric bg-turmeric-soft px-4 py-3 text-sm text-ink flex items-center gap-2.5">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isTe
                  ? 'ఈ ఈవెంట్‌కు ఇంకా వెండర్ కొటేషన్లు రాలేదు. కింద మీ అంచనా బడ్జెట్ మాత్రమే కనిపిస్తోంది.'
                  : 'No vendor quotations received for this event yet. Showing your planned budget only.'}
              </span>
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-6 border-y border-hairline py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                {isTe ? 'మొత్తం అంచనా బడ్జెట్' : 'Total planned'}
              </p>
              <p className="font-heading text-2xl font-bold text-ink tabular-nums mt-0.5">
                {formatINR(totalPlanned)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                {isTe ? 'మొత్తం కొటేషన్' : 'Total quoted'}
              </p>
              <p className="font-heading text-2xl font-bold text-ink tabular-nums mt-0.5">
                {activeQuote ? formatINR(totalQuoted) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                {isTe ? 'తేడా' : 'Variance'}
              </p>
              <p
                className={`font-heading text-2xl font-bold tabular-nums mt-0.5 ${
                  !activeQuote
                    ? 'text-ink-subtle'
                    : isOverBudget
                      ? 'text-kumkum'
                      : 'text-mango'
                }`}
              >
                {activeQuote
                  ? `${totalDelta > 0 ? '+' : '-'}${formatINR(Math.abs(totalDelta))}`
                  : '—'}
              </p>
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-turmeric border border-marigold-deep/40" aria-hidden="true" />
                {isTe ? 'అంచనా బడ్జెట్' : 'Planned'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-marigold" aria-hidden="true" />
                {isTe ? 'కొటేషన్ (బడ్జెట్ లోపల)' : 'Quoted (within)'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-kumkum" aria-hidden="true" />
                {isTe ? 'కొటేషన్ (ఎక్కువ)' : 'Quoted (over budget)'}
              </span>
            </div>

            <div className="divide-y divide-hairline border-y border-hairline">
              {rows.map((row) => {
                const plannedPct = Math.round((row.planned / maxBarValue) * 100);
                const quotedPct = Math.round((row.quoted / maxBarValue) * 100);
                const over = row.included && row.delta > 0;

                return (
                  <div key={row.svcId} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-sm sm:text-base font-semibold text-ink">
                        {row.label}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums">
                        <span className="text-ink-muted">
                          {isTe ? 'అంచనా:' : 'Planned:'}{' '}
                          <strong className="text-ink">{formatINR(row.planned)}</strong>
                        </span>
                        <span className="text-ink-muted">
                          {isTe ? 'కొటేషన్:' : 'Quoted:'}{' '}
                          <strong className="text-ink">
                            {row.included ? formatINR(row.quoted) : isTe ? 'చేర్చలేదు' : 'Not quoted'}
                          </strong>
                        </span>
                        {row.included && row.delta !== 0 && (
                          <span
                            className={`inline-flex items-center gap-1 font-semibold text-xs ${
                              over ? 'text-kumkum' : 'text-mango'
                            }`}
                          >
                            {over ? (
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {over
                              ? `+${formatINR(row.delta)}`
                              : `-${formatINR(Math.abs(row.delta))}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full rounded-full bg-warm-band overflow-hidden">
                        <div
                          className="h-full rounded-full bg-turmeric transition-all"
                          style={{ width: `${Math.max(row.planned > 0 ? 3 : 0, plannedPct)}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      {activeQuote && (
                        <div className="h-2.5 w-full rounded-full bg-warm-band overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              over ? 'bg-kumkum' : 'bg-marigold'
                            }`}
                            style={{ width: `${Math.max(row.quoted > 0 ? 3 : 0, quotedPct)}%` }}
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
