import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
  Users,
} from 'lucide-react';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { Modal } from '../components/ui/Modal';
import {
  PermissionStatusBadge,
  TicketStatusBadge,
  VerificationBadge,
} from '../components/ui/StatusBadge';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getMandalLabel } from '../lib/constants';
import type { PermissionStatus, TicketStatus, VendorProfile } from '../types';

type StaffTab = 'all' | 'vendors' | 'permissions' | 'tickets';

export const StaffPortalPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';
  const {
    events,
    vendors,
    permissions,
    tickets,
    staffUpdatePermission,
    staffVerifyVendor,
    staffUpdateTicket,
  } = useData();

  const [tab, setTab] = useState<StaffTab>('all');
  const [permDrafts, setPermDrafts] = useState<
    Record<string, { status: PermissionStatus; clarification: string; note: string }>
  >({});
  const [ticketDrafts, setTicketDrafts] = useState<
    Record<string, { status: TicketStatus; response: string }>
  >({});
  const [rejectTarget, setRejectTarget] = useState<VendorProfile | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const stats = useMemo(
    () => ({
      totalVendors: vendors.length,
      pendingVendors: vendors.filter((v) => v.verificationStatus === 'pending').length,
      pendingPerms: permissions.filter(
        (p) => p.status === 'clarification_needed' || p.status === 'resubmitted' || p.status === 'preparing'
      ).length,
      openTickets: tickets.filter((tk) => tk.status !== 'resolved').length,
    }),
    [permissions, tickets, vendors]
  );

  const handleSavePermission = async (permId: string) => {
    const existing = permissions.find((p) => p.id === permId);
    if (!existing) return;
    const draft = permDrafts[permId] || {
      status: existing.status,
      clarification: existing.clarificationRequest || '',
      note: existing.staffNote || '',
    };
    await staffUpdatePermission(
      permId,
      draft.status,
      draft.clarification.trim() || undefined,
      draft.note.trim() || undefined
    );
    setToast(
      isTe
        ? 'అనుమతి స్థితి అప్‌డేట్ అయింది. కస్టమర్‌కు నోటిఫికేషన్ పంపబడింది.'
        : 'Permission status saved and customer notified.'
    );
  };

  const handleSaveTicket = async (ticketId: string) => {
    const existing = tickets.find((tk) => tk.id === ticketId);
    if (!existing) return;
    const draft = ticketDrafts[ticketId] || {
      status: existing.status,
      response: existing.staffResponse || '',
    };
    await staffUpdateTicket(ticketId, draft.status, draft.response.trim());
    setToast(
      isTe
        ? 'సహాయ అభ్యర్థన అప్‌డేట్ అయింది. కస్టమర్‌కు నోటిఫికేషన్ పంపబడింది.'
        : 'Reply saved and customer notified.'
    );
  };

  const showVendors = tab === 'all' || tab === 'vendors';
  const showPermissions = tab === 'all' || tab === 'permissions';
  const showTickets = tab === 'all' || tab === 'tickets';

  return (
    <div className="space-y-6">
      <ExecutivePageHeader
        title={isTe ? 'సిబ్బంది & నిర్వహణ డెస్క్' : 'Management & Staff Desk'}
        subtitle={
          isTe
            ? 'వెండర్లను ధృవీకరించండి, అనుమతుల స్థితిని అప్‌డేట్ చేయండి మరియు కస్టమర్ అభ్యర్థనలకు సమాధానం ఇవ్వండి.'
            : 'Verify vendors, update permission statuses, and reply to customer support requests.'
        }
      />

      {/* Management KPI Strip (consistent with Customer & Vendor dashboards) */}
      <section aria-label={isTe ? 'నిర్వహణ సారాంశం' : 'Management summary'} className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setTab('vendors')}
          className="exec-kpi rounded-xl p-4 text-left cursor-pointer"
          style={{ borderTop: '3px solid #142B59' }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'మొత్తం వెండర్లు' : 'Total vendors'}
            </p>
            <Users className="w-4 h-4 text-[#142B59]" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-[#142B59] tabular-nums mt-2">
            {stats.totalVendors}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('vendors')}
          className="exec-kpi rounded-xl p-4 text-left cursor-pointer"
          style={{ borderTop: '3px solid #F28C0F' }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'ధృవీకరణ పెండింగ్' : 'Pending checks'}
            </p>
            <UserCheck className="w-4 h-4 text-marigold-deep" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-2">
            {stats.pendingVendors}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('permissions')}
          className="exec-kpi rounded-xl p-4 text-left cursor-pointer"
          style={{ borderTop: '3px solid #B3261E' }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'అనుమతుల పనులు' : 'Permission items'}
            </p>
            <ShieldAlert className="w-4 h-4 text-kumkum" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-kumkum tabular-nums mt-2">
            {stats.pendingPerms}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('tickets')}
          className="exec-kpi rounded-xl p-4 text-left cursor-pointer"
          style={{ borderTop: '3px solid #1F6B45' }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {isTe ? 'తెరిచిన ఫిర్యాదులు' : 'Open requests'}
            </p>
            <MessageSquare className="w-4 h-4 text-mango" aria-hidden="true" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-bold text-mango tabular-nums mt-2">
            {stats.openTickets}
          </p>
        </button>
      </section>

      {/* Queue filter tabs */}
      <div className="flex flex-wrap gap-2 border-b border-hairline pb-3" role="tablist" aria-label={isTe ? 'నిర్వహణ విభాగాలు' : 'Management sections'}>
        {(
          [
            { id: 'all', label: isTe ? 'అన్నీ' : 'Overview (All)' },
            { id: 'vendors', label: isTe ? `వెండర్లు (${vendors.length})` : `Vendors (${vendors.length})` },
            { id: 'permissions', label: isTe ? `అనుమతులు (${permissions.length})` : `Permissions (${permissions.length})` },
            { id: 'tickets', label: isTe ? `సహాయ అభ్యర్థనలు (${tickets.length})` : `Support (${tickets.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              tab === item.id
                ? 'toran-nav-active border-transparent'
                : 'bg-surface border-hairline-strong text-ink-muted hover:text-ink hover:bg-warm-band'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {toast && (
        <div
          role="status"
          className="border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex items-center justify-between gap-2 rounded-r-lg"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
            {isTe ? 'మూసివేయి' : 'Close'}
          </button>
        </div>
      )}

      {/* 1. Vendor Verification */}
      {showVendors && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-ink flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#142B59]" aria-hidden="true" />
            <span>{isTe ? 'వెండర్ ధృవీకరణ' : 'Vendor verification'}</span>
          </h2>
          <ul className="space-y-3">
            {vendors.map((v) => (
              <li
                key={v.id}
                className="surface-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading text-base font-bold text-ink">
                      {isTe ? v.businessNameTe : v.businessName}
                    </p>
                    <VerificationBadge status={v.verificationStatus} />
                  </div>
                  <p className="text-xs text-ink-muted">
                    {getMandalLabel(v.mandal, lang)} · {v.yearsExperience}{' '}
                    {isTe ? 'సం. అనుభవం' : 'yrs exp'}
                    {v.maxGuestCapacity ? ` · Max ${v.maxGuestCapacity} ${isTe ? 'అతిథులు' : 'guests'}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await staffVerifyVendor(v.id, 'verified');
                      setToast(
                        isTe
                          ? `${v.businessNameTe} ధృవీకరించబడింది.`
                          : `${v.businessName} marked as Verified.`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-mango-soft border border-mango/45 hover:bg-mango hover:text-white px-3 py-1.5 text-xs font-semibold text-mango transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isTe ? 'ధృవీకరించు' : 'Verify'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await staffVerifyVendor(v.id, 'pending');
                      setToast(
                        isTe
                          ? `${v.businessNameTe} పెండింగ్‌లోకి మార్చబడింది.`
                          : `${v.businessName} moved to Under review.`
                      );
                    }}
                    className="rounded-lg btn-secondary px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {isTe ? 'పెండింగ్' : 'Under review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectTarget(v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-kumkum/40 bg-white hover:bg-kumkum-soft px-3 py-1.5 text-xs font-semibold text-kumkum cursor-pointer"
                  >
                    <ShieldX className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isTe ? 'తిరస్కరించు' : 'Decline'}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 2. Permission Status Updates */}
      {showPermissions && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-ink flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#142B59]" aria-hidden="true" />
            <span>{isTe ? 'అనుమతుల స్థితి అప్‌డేట్ (నమూనా)' : 'Permission status updates (sample)'}</span>
          </h2>
          <ul className="space-y-3">
            {permissions.map((perm) => {
              const ev = events.find((e) => e.id === perm.eventId);
              const draft = permDrafts[perm.id] || {
                status: perm.status,
                clarification: perm.clarificationRequest || '',
                note: perm.staffNote || '',
              };
              return (
                <li key={perm.id} className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-heading text-base font-bold text-ink">
                        {isTe ? perm.departmentPlaceholderTe : perm.departmentPlaceholderEn}
                      </p>
                      {ev && <p className="text-xs text-ink-muted">{ev.title}</p>}
                    </div>
                    <PermissionStatusBadge status={perm.status} />
                  </div>

                  {perm.customerResponse && (
                    <p className="text-xs bg-mango-soft/60 border-l-2 border-mango px-3 py-2 text-ink rounded-r">
                      <strong>{isTe ? 'కస్టమర్ వివరణ:' : 'Customer reply:'}</strong>{' '}
                      {perm.customerResponse}
                    </p>
                  )}

                  <div className="grid sm:grid-cols-3 gap-3">
                    <select
                      aria-label="Permission status"
                      value={draft.status}
                      onChange={(e) =>
                        setPermDrafts((prev) => ({
                          ...prev,
                          [perm.id]: { ...draft, status: e.target.value as PermissionStatus },
                        }))
                      }
                      className="form-field !py-2"
                    >
                      <option value="not_started">{isTe ? 'ప్రారంభం కాలేదు' : 'Not started'}</option>
                      <option value="preparing">{isTe ? 'సిద్ధం చేస్తున్నాం' : 'Preparing'}</option>
                      <option value="submitted">{isTe ? 'సమర్పించబడింది' : 'Submitted'}</option>
                      <option value="clarification_needed">{isTe ? 'వివరణ అవసరం' : 'Details needed'}</option>
                      <option value="resubmitted">{isTe ? 'మళ్లీ సమర్పించబడింది' : 'Resubmitted'}</option>
                      <option value="approved">{isTe ? 'ఆమోదించబడింది' : 'Approved'}</option>
                      <option value="rejected">{isTe ? 'తిరస్కరించబడింది' : 'Rejected'}</option>
                    </select>
                    <input
                      type="text"
                      value={draft.clarification}
                      onChange={(e) =>
                        setPermDrafts((prev) => ({
                          ...prev,
                          [perm.id]: { ...draft, clarification: e.target.value },
                        }))
                      }
                      placeholder={
                        isTe ? 'వివరణ అభ్యర్థన (ఐచ్ఛికం)' : 'Ask customer for details (optional)'
                      }
                      className="form-field !py-2"
                    />
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setPermDrafts((prev) => ({
                          ...prev,
                          [perm.id]: { ...draft, note: e.target.value },
                        }))
                      }
                      placeholder={isTe ? 'సిబ్బంది గమనిక' : 'Internal / staff note'}
                      className="form-field !py-2"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSavePermission(perm.id)}
                    className="rounded-lg toran-btn-primary px-4 py-2 text-xs font-heading font-bold cursor-pointer"
                  >
                    {isTe ? 'స్థితి అప్‌డేట్ చేయి' : 'Save update'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 3. Customer Support Requests */}
      {showTickets && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-ink flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#142B59]" aria-hidden="true" />
            <span>
              {isTe ? 'కస్టమర్ సహాయ అభ్యర్థనలు' : 'Customer support requests'} ({tickets.length})
            </span>
          </h2>
          <ul className="space-y-3">
            {tickets.map((tk) => {
              const draft = ticketDrafts[tk.id] || {
                status: tk.status,
                response: tk.staffResponse || '',
              };
              return (
                <li key={tk.id} className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] text-ink-subtle bg-warm-band px-2 py-0.5 rounded mr-2">
                        {tk.ticketCode}
                      </span>
                      <span className="font-heading text-sm sm:text-base font-bold text-ink">
                        {tk.subject}
                      </span>
                    </div>
                    <TicketStatusBadge status={tk.status} />
                  </div>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{tk.description}</p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <select
                      aria-label="Ticket status"
                      value={draft.status}
                      onChange={(e) =>
                        setTicketDrafts((prev) => ({
                          ...prev,
                          [tk.id]: { ...draft, status: e.target.value as TicketStatus },
                        }))
                      }
                      className="form-field py-2 sm:w-44 shrink-0"
                    >
                      <option value="open">{isTe ? 'తెరిచి ఉంది' : 'Open'}</option>
                      <option value="in_review">{isTe ? 'పరిశీలనలో ఉంది' : 'In review'}</option>
                      <option value="resolved">{isTe ? 'పరిష్కరించబడింది' : 'Resolved'}</option>
                    </select>
                    <input
                      type="text"
                      value={draft.response}
                      onChange={(e) =>
                        setTicketDrafts((prev) => ({
                          ...prev,
                          [tk.id]: { ...draft, response: e.target.value },
                        }))
                      }
                      placeholder={isTe ? 'కస్టమర్‌కు సమాధానం' : 'Reply to customer'}
                      className="form-field py-2 sm:flex-1 min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveTicket(tk.id)}
                      className="rounded-lg toran-btn-primary px-4 py-2 text-xs font-heading font-bold cursor-pointer shrink-0"
                    >
                      {isTe ? 'సమాధానం పంపు' : 'Send reply'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Confirmation Modal before declining vendor */}
      <Modal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title={isTe ? 'వెండర్‌ను తిరస్కరించాలా?' : 'Mark vendor as Not verified?'}
      >
        {rejectTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted leading-relaxed">
              {isTe
                ? `"${rejectTarget.businessNameTe}" ను ధృవీకరించబడలేదు అని గుర్తించాలా? మీరు తర్వాత ఎప్పుడైనా మార్చవచ్చు.`
                : `This marks "${rejectTarget.businessName}" as Not verified. Customers will see that badge next to their quotes.`}
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg btn-secondary px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {isTe ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = rejectTarget;
                  await staffVerifyVendor(target.id, 'rejected');
                  setRejectTarget(null);
                  setToast(
                    isTe
                      ? `${target.businessNameTe} తిరస్కరించబడింది.`
                      : `${target.businessName} marked as Not verified.`
                  );
                }}
                className="rounded-lg btn-danger px-4 py-2 text-sm font-heading font-bold cursor-pointer"
              >
                {isTe ? 'తిరస్కరించు' : 'Decline vendor'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
