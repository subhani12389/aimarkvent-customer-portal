import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  FileSpreadsheet,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { GarlandTimeline } from '../components/ui/GarlandTimeline';
import { EventStatusBadge, PermissionStatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getMandalLabel } from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';

export const DashboardPage: React.FC = () => {
  const { lang } = useLang();
  const { user } = useAuth();
  const { events, quotations, permissions, tickets, loading, error, refresh } = useData();

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.status !== 'completed' && e.status !== 'cancelled')
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    [events]
  );

  const featuredEvent = useMemo(
    () =>
      upcomingEvents.find((e) => e.status === 'quotes_received') ||
      upcomingEvents.find((e) => e.status !== 'draft') ||
      upcomingEvents[0],
    [upcomingEvents]
  );

  const newQuotes = useMemo(
    () => quotations.filter((q) => q.status === 'pending' && q.eventId !== 'evt-past-anniversary'),
    [quotations]
  );

  const permissionAlerts = useMemo(
    () =>
      permissions.filter(
        (p) => p.status === 'clarification_needed' || p.status === 'rejected'
      ),
    [permissions]
  );

  const drafts = useMemo(() => events.filter((e) => e.status === 'draft'), [events]);

  const openTickets = useMemo(() => tickets.filter((tk) => tk.status !== 'resolved'), [tickets]);

  const pendingActionsCount =
    drafts.length +
    permissionAlerts.length +
    (events.some((e) => e.status === 'quotes_received') ? 1 : 0);

  const totalPlannedBudget = useMemo(
    () => upcomingEvents.reduce((sum, e) => sum + (e.totalPlannedBudget || 0), 0),
    [upcomingEvents]
  );

  const totalCommittedQuotes = useMemo(
    () =>
      quotations
        .filter((q) => q.status === 'accepted' && q.eventId !== 'evt-past-anniversary')
        .reduce((sum, q) => sum + (q.totalPrice || 0), 0),
    [quotations]
  );

  const budgetPct = totalPlannedBudget > 0 ? Math.min(100, Math.round((totalCommittedQuotes / totalPlannedBudget) * 100)) : 0;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  const isTe = lang === 'te';

  return (
    <div className="space-y-7">
      {/* Executive Co-Branded Hero Command Banner */}
      <section className="exec-hero rounded-2xl p-6 sm:p-8 text-white">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-turmeric">
                <span className="w-2 h-2 rounded-full bg-[#4ADE80] live-dot" aria-hidden="true" />
                <span>
                  {isTe
                    ? 'ఎన్టీఆర్ జిల్లా పైలట్ · ఏక గవాక్ష కమాండ్ సెంటర్'
                    : 'NTR District Pilot · Event Portal'}
                </span>
              </div>
            </div>
            <h1 className="font-heading text-2xl sm:text-4xl font-bold leading-tight text-white mt-3.5">
              {isTe ? 'నమస్కారం' : 'Welcome back'}
              {user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/85 leading-relaxed">
              {isTe
                ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వ ఎన్టీఆర్ జిల్లా పైలట్‌లో రాబోయే ఈవెంట్లు, వెండర్ కొటేషన్లు, బడ్జెట్ మరియు అనుమతుల స్థితి ఒకే చోట.'
                : 'Plan upcoming events, compare verified vendor quotes, track budgets, and monitor permissions from one trusted place.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/book"
                className="inline-flex items-center justify-center gap-2 rounded-lg toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold shrink-0"
              >
                <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                <span>{isTe ? 'ఈవెంట్ బుక్ చేయండి' : 'Book an event'}</span>
              </Link>
              <Link
                to="/permissions"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 hover:bg-white/18 px-4 py-2.5 text-sm font-heading font-semibold text-white transition-colors shrink-0"
              >
                <ShieldCheck className="w-4 h-4 text-turmeric" aria-hidden="true" />
                <span>{isTe ? 'అనుమతుల ట్రాకర్' : 'View Permissions'}</span>
              </Link>
            </div>
          </div>

          <div className="ap-crest-dark rounded-2xl p-4 sm:p-5 flex items-center gap-4 lg:flex-col lg:text-center lg:min-w-[205px] shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white p-1.5 shadow-lg ring-2 ring-turmeric/50 shrink-0 flex items-center justify-center">
              <img
                src="/brand/ap-government-logo.webp"
                alt="Government of Andhra Pradesh emblem"
                loading="eager"
                decoding="sync"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-snug">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-turmeric">
                {isTe ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం' : 'Government of'}
              </p>
              <p className="font-heading text-sm sm:text-base font-bold text-white">
                {isTe ? 'ఎన్టీఆర్ జిల్లా' : 'Andhra Pradesh'}
              </p>
              <p className="text-[11px] text-white/75 mt-0.5">
                {isTe ? 'సంపూర్ణ ఈవెంట్ నిర్వహణ పైలట్' : 'NTR District Event Pilot'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions Strip */}
      <section aria-label={isTe ? 'త్వరిత పనులు' : 'Quick actions'} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/book', label: isTe ? 'ఈవెంట్ బుక్' : 'Book Event', sub: isTe ? 'కొత్త అభ్యర్థన' : 'Start new request', icon: CalendarPlus, tone: 'text-marigold-deep bg-marigold-soft' },
          { to: '/quotations', label: isTe ? 'కొటేషన్లు' : 'Quotations', sub: isTe ? 'ధరలు పోల్చండి' : 'Compare vendor quotes', icon: FileSpreadsheet, tone: 'text-[#1D4ED8] bg-[#EFF6FF]' },
          { to: '/budget', label: isTe ? 'బడ్జెట్' : 'Budget', sub: isTe ? 'అంచనా vs కోట్' : 'Planned vs quoted', icon: Wallet, tone: 'text-mango bg-mango-soft' },
          { to: '/permissions', label: isTe ? 'అనుమతులు' : 'Permissions', sub: isTe ? 'స్థితిని చూడండి' : 'Track office status', icon: ShieldCheck, tone: 'text-kumkum bg-kumkum-soft' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="quick-action-tile rounded-xl p-3.5 flex items-center gap-3 group">
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.tone}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-heading text-sm font-bold text-ink group-hover:text-mango transition-colors truncate">
                  {item.label}
                </span>
                <span className="block text-[11px] text-ink-muted truncate mt-0.5">{item.sub}</span>
              </span>
            </Link>
          );
        })}
      </section>

      {/* Elevated KPI Bento Grid */}
      <section
        aria-label={isTe ? 'సారాంశం' : 'Quick summary'}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Link
          to="/events"
          className="exec-kpi rounded-2xl p-4 sm:p-5 group block"
          style={{ '--kpi-accent': 'linear-gradient(90deg, #102552, #2563EB)' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'రాబోయే ఈవెంట్లు' : 'Upcoming events'}
            </p>
            <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-3xl font-bold text-[#102552] tabular-nums mt-2.5 group-hover:text-[#1D4ED8] transition-colors">
            {upcomingEvents.length}
          </p>
          <p className="text-[11px] font-semibold text-[#1D4ED8] mt-1.5 inline-flex items-center gap-1">
            <span>{isTe ? 'వివరాలు' : 'See events'}</span>
            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </p>
        </Link>

        <Link
          to="/quotations"
          className="exec-kpi rounded-2xl p-4 sm:p-5 group block"
          style={{ '--kpi-accent': 'linear-gradient(90deg, #F28C0F, #F6C21C)' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'కొత్త కొటేషన్లు' : 'New quotes'}
            </p>
            <span className="w-8 h-8 rounded-lg bg-marigold-soft text-marigold-deep flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-3xl font-bold text-ink tabular-nums mt-2.5 group-hover:text-marigold-deep transition-colors">
            {newQuotes.length}
          </p>
          <p className="text-[11px] font-semibold text-marigold-deep mt-1.5 inline-flex items-center gap-1">
            <span>{isTe ? 'పోల్చండి' : 'Compare'}</span>
            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </p>
        </Link>

        <Link
          to="/permissions"
          className="exec-kpi rounded-2xl p-4 sm:p-5 group block"
          style={
            {
              '--kpi-accent':
                permissionAlerts.length > 0
                  ? 'linear-gradient(90deg, #B3261E, #F28C0F)'
                  : 'linear-gradient(90deg, #16A34A, #1F6B45)',
            } as React.CSSProperties
          }
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'అనుమతి హెచ్చరికలు' : 'Permission alerts'}
            </p>
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                permissionAlerts.length > 0
                  ? 'bg-kumkum-soft text-kumkum'
                  : 'bg-mango-soft text-mango'
              }`}
            >
              {permissionAlerts.length > 0 ? (
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </div>
          <p
            className={`font-heading text-3xl font-bold tabular-nums mt-2.5 ${
              permissionAlerts.length > 0 ? 'text-kumkum' : 'text-mango'
            }`}
          >
            {permissionAlerts.length}
          </p>
          <p
            className={`text-[11px] font-semibold mt-1.5 inline-flex items-center gap-1 ${
              permissionAlerts.length > 0 ? 'text-kumkum' : 'text-mango'
            }`}
          >
            <span>{isTe ? 'ట్రాక్ చేయండి' : 'Check status'}</span>
            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </p>
        </Link>

        <Link
          to={newQuotes.length > 0 ? '/quotations' : drafts.length > 0 ? '/events' : permissionAlerts.length > 0 ? '/permissions' : '/support'}
          className="exec-kpi rounded-xl p-4 sm:p-5 group block"
          style={{ '--kpi-accent': 'linear-gradient(90deg, #1F6B45, #4ADE80)' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'పెండింగ్ పనులు' : 'Pending actions'}
            </p>
            <span className="w-8 h-8 rounded-lg bg-mango-soft text-mango flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-3xl font-bold text-ink tabular-nums mt-2.5 group-hover:text-mango transition-colors">
            {pendingActionsCount}
          </p>
          <p className="text-[11px] font-semibold text-mango mt-1.5 inline-flex items-center gap-1">
            <span>{isTe ? 'చూడండి' : 'See list'}</span>
            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </p>
        </Link>
      </section>

      {/* Live Portfolio Budget Snapshot */}
      {totalPlannedBudget > 0 && (
        <section className="exec-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-mango-soft text-mango flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                {isTe ? 'మొత్తం ఈవెంట్ బడ్జెట్ అవలోకనం' : 'Your event budget so far'}
              </p>
              <p className="font-heading text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5">
                {formatINR(totalPlannedBudget)}{' '}
                <span className="text-xs font-medium text-ink-muted">
                  · {formatINR(totalCommittedQuotes)} {isTe ? 'ఆమోదించిన కొటేషన్లు' : 'accepted'} ({budgetPct}%)
                </span>
              </p>
            </div>
          </div>
          <div className="sm:w-64 space-y-1.5 shrink-0">
            <div className="h-2.5 rounded-full bg-warm-band overflow-hidden border border-hairline/70">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(budgetPct, totalCommittedQuotes > 0 ? 6 : 0)}%`,
                  background: 'linear-gradient(90deg, #1F6B45 0%, #F28C0F 100%)',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-ink-muted">{budgetPct}% {isTe ? 'నిబద్ధమైంది' : 'used'}</span>
              <Link to="/budget" className="text-mango hover:underline">
                {isTe ? 'బడ్జెట్ వివరాలు' : 'See budget'} →
              </Link>
            </div>
          </div>
        </section>
      )}

      {!featuredEvent ? (
        <EmptyState
          title={isTe ? 'ఇంకా రాబోయే ఈవెంట్లు లేవు' : 'No upcoming events yet'}
          body={
            isTe
              ? 'మీ మొదటి ఈవెంట్ అవసరాలను నమోదు చేసి ఎన్టీఆర్ జిల్లా వెండర్ల నుండి కొటేషన్లు పొందండి.'
              : 'Enter your event once to get vendor prices.'
          }
          action={
            <Link
              to="/book"
              className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-5 py-2.5 text-sm font-heading font-bold"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>{isTe ? 'ఈవెంట్ బుక్ చేయండి' : 'Book an event'}</span>
            </Link>
          }
        />
      ) : (
        <section className="toran-garland-wash rounded-xl border-y border-marigold/35 px-4 sm:px-6 pt-5 pb-2">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-ink/10">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-canvas/85 px-2 py-0.5 text-[11px] font-bold text-ink">
                  <Sparkles className="w-3 h-3 text-marigold" aria-hidden="true" />
                  {isTe ? 'ప్రధాన ఈవెంట్' : 'Next event'}
                </span>
                <EventStatusBadge status={featuredEvent.status} />
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink mt-1.5">
                {featuredEvent.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                  {formatDate(featuredEvent.eventDate, lang)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                  {getMandalLabel(featuredEvent.mandal, lang)}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-kumkum" aria-hidden="true" />
                  {featuredEvent.guestCount}
                </span>
              </div>
            </div>
            <Link
              to={`/events?event=${encodeURIComponent(featuredEvent.id)}`}
              className="inline-flex items-center gap-1.5 text-sm font-heading font-bold text-kumkum hover:underline"
            >
              <span>{isTe ? 'వివరాలు చూడండి' : 'View details'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <GarlandTimeline status={featuredEvent.status} />
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 space-y-6">
          <div className="exec-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-kumkum" aria-hidden="true" />
                <span>{isTe ? 'అనుమతి హెచ్చరికలు' : 'Permission alerts'}</span>
              </h2>
              <Link to="/permissions" className="text-xs font-semibold text-mango hover:underline">
                {isTe ? 'అన్నీ చూడండి' : 'Track all'} →
              </Link>
            </div>
            {permissionAlerts.length === 0 ? (
              <p className="text-sm text-ink-muted border-y border-hairline py-4">
                {isTe
                  ? 'ప్రస్తుతం పెండింగ్ అనుమతి వివరణలు లేవు.'
                  : 'No office asks for more details right now.'}
              </p>
            ) : (
              <ul className="divide-y divide-hairline border-y border-hairline">
                {permissionAlerts.map((perm) => (
                  <li key={perm.id} className="py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-sm font-semibold text-ink">
                        {isTe ? perm.departmentPlaceholderTe : perm.departmentPlaceholderEn}
                      </p>
                      <PermissionStatusBadge status={perm.status} />
                    </div>
                    {perm.clarificationRequest && (
                      <p className="text-xs text-ink-muted leading-relaxed">
                        {perm.clarificationRequest}
                      </p>
                    )}
                    <Link
                      to="/permissions"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-kumkum hover:underline"
                    >
                      <span>{isTe ? 'స్పందించి మళ్లీ సమర్పించండి' : 'Reply & send again'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="exec-card rounded-2xl p-5">
            <h2 className="font-heading text-lg font-semibold text-ink mb-3">
              {isTe ? 'పెండింగ్ పనులు' : 'Pending items'}
            </h2>
            <ul className="divide-y divide-hairline border-y border-hairline text-sm">
              {newQuotes.length > 0 && (
                <li className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet className="w-4 h-4 text-marigold-deep shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-ink">
                      {isTe
                        ? `${newQuotes.length} వెండర్ కొటేషన్లను పోల్చి నిర్ణయం తీసుకోండి.`
                        : `Review ${newQuotes.length} awaiting vendor quote(s).`}
                    </span>
                  </div>
                  <Link
                    to="/quotations"
                    className="text-xs font-bold text-kumkum hover:underline shrink-0"
                  >
                    {isTe ? 'పోల్చండి' : 'Compare'} →
                  </Link>
                </li>
              )}
              {drafts.map((d) => (
                <li key={d.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-ink">
                      {isTe
                        ? `డ్రాఫ్ట్ పూర్తి చేయండి: "${d.title}"`
                        : `Finish & send draft: "${d.title}"`}
                    </span>
                  </div>
                  <Link
                    to={`/book?edit=${encodeURIComponent(d.id)}`}
                    className="text-xs font-bold text-mango hover:underline shrink-0"
                  >
                    {isTe ? 'సవరించు' : 'Edit'} →
                  </Link>
                </li>
              ))}
              {openTickets.length > 0 && (
                <li className="py-3 flex items-center justify-between gap-3">
                  <span className="text-ink-muted">
                    {isTe
                      ? `${openTickets.length} సహాయ అభ్యర్థన పరిశీలనలో ఉంది.`
                      : `${openTickets.length} help request(s) open.`}
                  </span>
                  <Link to="/support" className="text-xs font-bold text-mango hover:underline shrink-0">
                    {isTe ? 'చూడండి' : 'View'} →
                  </Link>
                </li>
              )}
              {newQuotes.length === 0 && drafts.length === 0 && openTickets.length === 0 && (
                <li className="py-4 text-ink-muted">
                  {isTe ? 'పెండింగ్ పనులు ఏవీ లేవు.' : 'Nothing left to do right now.'}
                </li>
              )}
            </ul>
          </div>
        </section>

        <section className="lg:col-span-6 exec-card rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-heading text-lg font-semibold text-ink">
              {isTe ? 'రాబోయే అన్ని ఈవెంట్లు' : 'All upcoming events'}
            </h2>
            <Link to="/budget" className="inline-flex items-center gap-1 text-xs font-semibold text-mango hover:underline">
              <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isTe ? 'బడ్జెట్ పోలిక' : 'Budget view'}</span>
            </Link>
          </div>
          <ul className="divide-y divide-hairline border-y border-hairline">
            {upcomingEvents.map((ev) => {
              const qCount = quotations.filter((q) => q.eventId === ev.id).length;
              return (
                <li key={ev.id} className="py-4">
                  <Link
                    to={`/events?event=${encodeURIComponent(ev.id)}`}
                    className="flex items-start justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-base font-semibold text-ink group-hover:text-kumkum transition-colors">
                          {ev.title}
                        </p>
                        <EventStatusBadge status={ev.status} />
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {formatDate(ev.eventDate, lang)} · {getMandalLabel(ev.mandal, lang)} ·{' '}
                        {ev.guestCount} {isTe ? 'అతిథులు' : 'guests'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-heading text-sm font-bold text-ink tabular-nums">
                        {formatINR(ev.totalPlannedBudget)}
                      </p>
                      <p className="text-[11px] text-mango font-medium">
                        {qCount > 0
                          ? isTe
                            ? `${qCount} కొటేషన్లు`
                            : `${qCount} quote(s)`
                          : isTe
                            ? 'కొటేషన్లు లేవు'
                            : 'No quotes yet'}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-ink-subtle leading-relaxed">
            {isTe
              ? 'గమనిక: అనుమతుల విభాగంలోని వివరాలు సూచనాత్మక నమూనా (placeholder) మాత్రమే. తుది ఆమోదం సంబంధిత అధికారులదే.'
              : 'Note: Permission items shown here are only a guide. Approval is given only by the competent authority.'}
          </p>
        </section>
      </div>
    </div>
  );
};
