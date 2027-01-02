import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  ShieldX,
  UserCheck,
} from 'lucide-react';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import {
  PermissionStatusBadge,
  TicketStatusBadge,
  VerificationBadge,
} from '../components/ui/StatusBadge';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { getMandalLabel } from '../lib/constants';
import type { PermissionStatus, TicketStatus } from '../types';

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

  const [permDrafts, setPermDrafts] = useState<
    Record<string, { status: PermissionStatus; clarification: string; note: string }>
  >({});
  const [ticketDrafts, setTicketDrafts] = useState<
    Record<string, { status: TicketStatus; response: string }>
  >({});
  const [toast, setToast] = useState<string | null>(null);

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
        : 'Status saved! We alerted the customer.'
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
        : 'Reply saved! We alerted the customer.'
    );
  };

  return (
    <div className="space-y-10">
      <ExecutivePageHeader
        title={isTe ? 'సిబ్బంది నియంత్రణ స్క్రీన్' : 'Staff Desk'}
        subtitle={
          isTe
            ? 'అనుమతుల స్థితిని అప్‌డేట్ చేయండి, వెండర్లను ధృవీకరించండి మరియు ఫిర్యాదులకు స్పందించండి.'
            : 'Verify vendors, update permission statuses, and reply to customer support requests.'
        }
      />

      {toast && (
        <div
          role="status"
          className="border-l-4 border-mango bg-mango-soft px-4 py-3 text-sm font-medium text-mango flex items-center justify-between gap-2"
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
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-kumkum" aria-hidden="true" />
          <span>{isTe ? 'వెండర్ ధృవీకరణ' : 'Check vendors'}</span>
        </h2>
        <ul className="divide-y divide-hairline border-y border-hairline">
          {vendors.map((v) => (
            <li
              key={v.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-heading text-base font-bold text-ink">
                    {isTe ? v.businessNameTe : v.businessName}
                  </p>
                  <VerificationBadge status={v.verificationStatus} />
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  {getMandalLabel(v.mandal, lang)} · {v.yearsExperience}{' '}
                  {isTe ? 'సం. అనుభవం' : 'yrs exp'}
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
                        : `${v.businessName} marked Verified.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-mango-soft border border-mango/45 hover:bg-mango hover:text-canvas px-3 py-1.5 text-xs font-semibold text-mango transition-colors cursor-pointer"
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
                        : `${v.businessName} set to Pending.`
                    );
                  }}
                  className="rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer"
                >
                  {isTe ? 'పెండింగ్' : 'Pending'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(isTe ? `${v.businessNameTe} ను తిరస్కరించాలా?` : `Mark "${v.businessName}" as Not verified?`)) return;
                    await staffVerifyVendor(v.id, 'rejected');
                    setToast(
                      isTe
                        ? `${v.businessNameTe} తిరస్కరించబడింది.`
                        : `${v.businessName} marked Not verified.`
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-kumkum/40 bg-canvas hover:bg-kumkum-soft px-3 py-1.5 text-xs font-semibold text-kumkum cursor-pointer"
                >
                  <ShieldX className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isTe ? 'తిరస్కరించు' : 'Reject'}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Permission Status Updates */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-kumkum" aria-hidden="true" />
          <span>{isTe ? 'అనుమతుల స్థితి అప్‌డేట్ (నమూనా)' : 'Permission status updates (sample)'}</span>
        </h2>
        <ul className="divide-y divide-hairline border-y border-hairline">
          {permissions.map((perm) => {
            const ev = events.find((e) => e.id === perm.eventId);
            const draft = permDrafts[perm.id] || {
              status: perm.status,
              clarification: perm.clarificationRequest || '',
              note: perm.staffNote || '',
            };
            return (
              <li key={perm.id} className="py-5 space-y-3">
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
                  <p className="text-xs bg-mango-soft/55 border-l-2 border-mango px-3 py-2 text-ink">
                    <strong>{isTe ? 'కస్టమర్ వివరణ:' : 'Customer response:'}</strong>{' '}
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
                    className="rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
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
                      isTe ? 'వివరణ అభ్యర్థన (ఐచ్ఛికం)' : 'Clarification request (optional)'
                    }
                    className="rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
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
                    placeholder={isTe ? 'సిబ్బంది గమనిక' : 'Staff note'}
                    className="rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSavePermission(perm.id)}
                  className="rounded-md toran-btn-primary px-4 py-2 text-xs font-heading font-bold cursor-pointer"
                >
                  {isTe ? 'స్థితి అప్‌డేట్ చేయి' : 'Save permission update'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. Customer Support Tickets */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink">
          {isTe ? 'కస్టమర్ ఫిర్యాదులు' : 'Customer help requests'} ({tickets.length})
        </h2>
        <ul className="divide-y divide-hairline border-y border-hairline">
          {tickets.map((tk) => {
            const draft = ticketDrafts[tk.id] || {
              status: tk.status,
              response: tk.staffResponse || '',
            };
            return (
              <li key={tk.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-heading text-sm font-bold text-ink">
                    {tk.ticketCode} — {tk.subject}
                  </p>
                  <TicketStatusBadge status={tk.status} />
                </div>
                <p className="text-xs text-ink-muted">{tk.description}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    aria-label="Ticket status"
                    value={draft.status}
                    onChange={(e) =>
                      setTicketDrafts((prev) => ({
                        ...prev,
                        [tk.id]: { ...draft, status: e.target.value as TicketStatus },
                      }))
                    }
                    className="rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-xs font-semibold text-ink"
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
                    placeholder={isTe ? 'కస్టమర్‌కు సమాధానం' : 'Response to customer'}
                    className="flex-1 rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveTicket(tk.id)}
                    className="rounded-md toran-btn-primary px-4 py-2 text-xs font-heading font-bold cursor-pointer shrink-0"
                  >
                    {isTe ? 'సేవ్' : 'Update'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
