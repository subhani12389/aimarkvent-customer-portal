import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Info,
  MessageSquarePlus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { Modal } from '../components/ui/Modal';
import { PermissionStatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { formatDate } from '../lib/format';
import type { PermissionItem } from '../types';

export const PermissionsPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';
  const { isDemoMode, switchDemoRole } = useAuth();
  const { events, permissions, respondToPermission, loading, error, refresh } = useData();

  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [activePerm, setActivePerm] = useState<PermissionItem | null>(null);
  const [responseText, setResponseText] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (selectedEventId === 'all') return permissions;
    return permissions.filter((p) => p.eventId === selectedEventId);
  }, [permissions, selectedEventId]);

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePerm || !responseText.trim()) return;
    setSaving(true);
    try {
      await respondToPermission(activePerm.id, responseText.trim());
      setActivePerm(null);
      setResponseText('');
      setToast(
        isTe
          ? 'మీ వివరణ నమోదైంది. స్థితి "మళ్లీ సమర్పించబడింది" గా అప్‌డేట్ అయింది.'
          : 'Your response was saved and status updated to Resubmitted for staff review.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <ExecutivePageHeader
        title={isTe ? 'అనుమతుల ట్రాకింగ్' : 'Permission Tracking'}
        subtitle={
          isTe
            ? 'సంప్రదించాల్సిన శాఖలు (నమూనా), అవసరమైన పత్రాలు మరియు దరఖాస్తు స్థితి.'
            : 'Department clearance checklist, required documents, clarification requests, and real-time status tracking.'
        }
        actions={
          <select
            aria-label={isTe ? 'ఈవెంట్ ద్వారా ఫిల్టర్' : 'Filter by event'}
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full sm:w-56 rounded-lg border border-white/25 bg-canvas px-3 py-2 text-sm font-medium text-ink shadow-sm"
          >
            <option value="all">{isTe ? 'అన్ని ఈవెంట్లు' : 'All events'}</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        }
      />

      {/* REQUIRED EXACT DISCLAIMER */}
      <div
        role="note"
        className="border-l-4 border-kumkum bg-kumkum-soft/75 px-4 py-3.5 flex items-start gap-3"
      >
        <Info className="w-5 h-5 text-kumkum shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm leading-relaxed text-ink">
          <p className="font-heading font-bold text-kumkum">
            {isTe ? 'ముఖ్యమైన గమనిక' : 'Important disclaimer'}
          </p>
          <p className="mt-0.5 font-medium">
            {isTe
              ? 'ఈ పోర్టల్ దరఖాస్తులను సిద్ధం చేయడానికి మరియు ట్రాక్ చేయడానికి మాత్రమే సహాయపడుతుంది. ఆమోదం కేవలం సమర్థ అధికారులచే మాత్రమే ఇవ్వబడుతుంది. ప్రతి శాఖతో అవసరాలను నేరుగా నిర్ధారించుకోండి.'
              : 'The portal helps prepare and track applications. Approval is given only by the competent authority. Confirm requirements with each department.'}
          </p>
          {isDemoMode && (
            <button
              type="button"
              onClick={() => switchDemoRole('staff')}
              className="mt-1.5 text-xs font-bold text-kumkum underline cursor-pointer"
            >
              {isTe
                ? 'సిబ్బంది స్క్రీన్‌లో స్థితిని అప్‌డేట్ చేసి పరీక్షించండి →'
                : 'Switch to Staff view to test updating statuses →'}
            </button>
          )}
        </div>
      </div>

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

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" aria-hidden="true" />}
          title={isTe ? 'అనుమతుల జాబితా ఖాళీగా ఉంది' : 'No permission checklist items yet'}
          body={
            isTe
              ? 'మీరు ఈవెంట్ విచారణ సమర్పించిన తర్వాత సూచనాత్మక నమూనా జాబితా ఇక్కడ కనిపిస్తుంది.'
              : 'Submit an event enquiry to start preparing placeholder department checklists.'
          }
        />
      ) : (
        <ul className="divide-y divide-hairline border-y border-hairline">
          {filtered.map((item) => {
            const ev = events.find((e) => e.id === item.eventId);
            return (
              <li key={item.id} className="py-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-bold text-ink">
                        {isTe ? item.departmentPlaceholderTe : item.departmentPlaceholderEn}
                      </h2>
                      <PermissionStatusBadge status={item.status} />
                      <span className="rounded bg-warm-band px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                        {isTe ? 'నమూనా / Placeholder' : 'Placeholder'}
                      </span>
                    </div>
                    {ev && (
                      <p className="text-xs font-medium text-ink-subtle">
                        {ev.title} · {isTe ? 'చివరి అప్‌డేట్' : 'Updated'}:{' '}
                        {formatDate(item.updatedAt, lang)}
                      </p>
                    )}
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {isTe ? item.purposePlaceholderTe : item.purposePlaceholderEn}
                    </p>
                  </div>

                  {item.status === 'clarification_needed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivePerm(item);
                        setResponseText(item.customerResponse || '');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-4 py-2 text-xs font-heading font-bold shrink-0 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                      <span>{isTe ? 'స్పందించి మళ్లీ సమర్పించండి' : 'Respond & resubmit'}</span>
                    </button>
                  )}
                </div>

                {/* Required documents list (placeholder) */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                    {isTe ? 'సూచనాత్మక అవసరమైన పత్రాలు' : 'Required documents (placeholder)'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.requiredDocs.map((doc) => (
                      <span
                        key={doc}
                        className="inline-flex items-center gap-1.5 rounded-full bg-warm-band border border-hairline px-2.5 py-0.5 text-xs text-ink"
                      >
                        <FileText className="w-3 h-3 text-mango" aria-hidden="true" />
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>

                {item.clarificationRequest && (
                  <div className="border-l-4 border-kumkum bg-kumkum-soft/60 px-3.5 py-2.5 text-sm">
                    <p className="text-xs font-bold text-kumkum flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {isTe ? 'వివరణ అభ్యర్థన' : 'Clarification request'}
                    </p>
                    <p className="mt-0.5 text-ink">{item.clarificationRequest}</p>
                  </div>
                )}

                {item.customerResponse && (
                  <div className="border-l-4 border-mango bg-mango-soft/50 px-3.5 py-2.5 text-sm">
                    <p className="text-xs font-bold text-mango">
                      {isTe ? 'మీ వివరణ / మళ్లీ సమర్పణ' : 'Your response / resubmission'}
                    </p>
                    <p className="mt-0.5 text-ink">{item.customerResponse}</p>
                    {item.resubmittedAt && (
                      <p className="mt-1 text-[11px] text-ink-subtle">
                        {formatDate(item.resubmittedAt, lang)}
                      </p>
                    )}
                  </div>
                )}

                {item.staffNote && (
                  <p className="text-xs text-ink-subtle">
                    <strong>{isTe ? 'సిబ్బంది గమనిక:' : 'Staff note:'}</strong> {item.staffNote}
                  </p>
                )}

                {/* Submission channel + audit trail (PDF §7.5) */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-subtle">
                  <span className="rounded bg-warm-band border border-hairline px-2 py-0.5 font-medium text-ink-muted">
                    {isTe
                      ? 'బాహ్య / మాన్యువల్ దరఖాస్తు ట్రాకింగ్ — అధికారిక ప్రభుత్వ సమర్పణ కాదు'
                      : 'External application tracked here — not an official government submission'}
                  </span>
                  {item.triggeredBy && (
                    <span className="rounded bg-turmeric-soft px-2 py-0.5 font-medium text-ink">
                      {isTe ? 'ఆధారం:' : 'Flagged by:'} {item.triggeredBy}
                    </span>
                  )}
                </div>

                {item.auditTrail && item.auditTrail.length > 0 && (
                  <details className="pt-1 text-xs">
                    <summary className="cursor-pointer font-semibold text-mango hover:underline">
                      {isTe
                        ? `కార్యాచరణ / ఆడిట్ చరిత్ర (${item.auditTrail.length})`
                        : `Activity / audit trail (${item.auditTrail.length})`}
                    </summary>
                    <ol className="mt-2 ml-2 border-l-2 border-hairline pl-3 space-y-1.5 text-ink-muted">
                      {item.auditTrail.map((entry) => (
                        <li key={entry.id}>
                          <span className="font-semibold text-ink">
                            {isTe ? entry.actionTe : entry.actionEn}
                          </span>
                          <span className="block text-[10px] text-ink-subtle">
                            {entry.actor} · {formatDate(entry.at, lang)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={activePerm !== null}
        onClose={() => setActivePerm(null)}
        title={isTe ? 'వివరణ సమర్పించండి' : 'Submit clarification & resubmit'}
      >
        {activePerm && (
          <form onSubmit={handleResubmit} className="space-y-4">
            <p className="text-sm text-ink-muted">
              {isTe ? activePerm.departmentPlaceholderTe : activePerm.departmentPlaceholderEn}
            </p>
            {activePerm.clarificationRequest && (
              <p className="text-xs bg-kumkum-soft text-kumkum px-3 py-2 rounded font-medium">
                {activePerm.clarificationRequest}
              </p>
            )}
            <div>
              <label htmlFor="perm-resp" className="block text-sm font-semibold text-ink mb-1">
                {isTe ? 'మీ వివరణ' : 'Your response'} *
              </label>
              <textarea
                id="perm-resp"
                rows={4}
                required
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder={
                  isTe
                    ? 'అడిగిన వివరాలను లేదా మీరు డాక్యుమెంట్స్‌లో అప్‌లోడ్ చేసిన పత్రం పేరును రాయండి…'
                    : 'Provide the requested clarification or mention the file uploaded in Documents…'
                }
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActivePerm(null)}
                className="rounded-md border border-hairline-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-warm-band cursor-pointer"
              >
                {isTe ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-4 py-2 text-sm font-heading font-bold cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isTe ? 'మళ్లీ సమర్పించండి' : 'Resubmit'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
