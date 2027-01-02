import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderLock,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { formatDate } from '../lib/format';
import type { DocumentCategory } from '../types';

const CATEGORY_LABELS: Record<DocumentCategory, { en: string; te: string }> = {
  checklist: { en: 'Checklist', te: 'చెక్‌లిస్ట్' },
  receipt: { en: 'Receipts', te: 'రసీదులు' },
  noc: { en: 'NOCs / Letters', te: 'NOC / లేఖలు' },
  id_proof: { en: 'ID Proof', te: 'గుర్తింపు పత్రం' },
  venue_layout: { en: 'Venue Layout', te: 'వేదిక ప్లాన్' },
  other: { en: 'Other', te: 'ఇతరములు' },
};

const CHECKLIST_PLACEHOLDERS = [
  {
    key: 'event_brief',
    category: 'checklist' as DocumentCategory,
    en: 'Final guest count & schedule summary',
    te: 'తుది అతిథుల సంఖ్య & కార్యక్రమ షెడ్యూల్',
  },
  {
    key: 'receipt',
    category: 'receipt' as DocumentCategory,
    en: 'Offline advance / vendor payment receipts',
    te: 'ఆఫ్‌లైన్ అడ్వాన్స్ / వెండర్ రసీదులు',
  },
  {
    key: 'layout',
    category: 'venue_layout' as DocumentCategory,
    en: 'Venue or seating layout sketch (placeholder)',
    te: 'వేదిక లేదా సీటింగ్ లేఅవుట్ (నమూనా)',
  },
  {
    key: 'noc',
    category: 'noc' as DocumentCategory,
    en: 'Applicable department letters / NOCs (confirm directly with department)',
    te: 'వర్తించే శాఖల లేఖలు / NOCలు (సంబంధిత శాఖతో నిర్ధారించండి)',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const DocumentsPage: React.FC = () => {
  const { lang } = useLang();
  const isTe = lang === 'te';
  const { events, documents, uploadDocument, deleteDocument, downloadDocument, loading, error, refresh } =
    useData();

  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('receipt');
  const [targetEventId, setTargetEventId] = useState<string>('');
  const [file, setFile] = useState<File | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const resolvedUploadEvent = targetEventId || events[0]?.id || '';

  const filteredDocs = useMemo(() => {
    if (selectedEventId === 'all') return documents;
    return documents.filter((d) => d.eventId === selectedEventId);
  }, [documents, selectedEventId]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    setToast(null);
    if (!resolvedUploadEvent) {
      setFormErr(isTe ? 'ముందుగా ఒక ఈవెంట్‌ను ఎంచుకోండి.' : 'Please select an event first.');
      return;
    }
    if (!title.trim()) {
      setFormErr(isTe ? 'డాక్యుమెంట్ పేరు నమోదు చేయండి.' : 'Enter a title for the document.');
      return;
    }
    setUploading(true);
    try {
      await uploadDocument({
        eventId: resolvedUploadEvent,
        title: title.trim(),
        category,
        file,
      });
      setTitle('');
      setFile(undefined);
      if (fileRef.current) fileRef.current.value = '';
      setToast(
        isTe
          ? 'డాక్యుమెంట్ సురక్షితంగా జోడించబడింది (అధికృత వ్యక్తులకు మాత్రమే).'
          : 'Document saved securely (accessible only to authorised people).'
      );
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <header>
        <BrandLogo variant="watermark" className="mb-2" />
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
          {isTe ? 'డాక్యుమెంట్లు & రసీదులు' : 'Documents & Vault'}
        </h1>
        <p className="mt-1 text-sm sm:text-base text-ink-muted">
          {isTe
            ? 'ఈవెంట్ చెక్‌లిస్ట్, రసీదులు మరియు NOCలను ఒకే చోట సురక్షితంగా ఉంచండి.'
            : 'Keep your checklists, payment receipts, venue layouts, and NOCs in one private place.'}
        </p>
      </header>
      <div className="toran-divider -mt-2 w-28" aria-hidden="true" />

      <div className="border-l-4 border-mango bg-mango-soft/60 px-4 py-3 text-sm text-ink flex items-start gap-3">
        <Lock className="w-4 h-4 text-mango shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          {isTe
            ? 'ప్రైవేట్ యాక్సెస్: మీరు అప్‌లోడ్ చేసే డాక్యుమెంట్లు మీకు మరియు అధికృత పోర్టల్ సిబ్బందికి మాత్రమే కనిపిస్తాయి (Supabase Storage RLS ద్వారా రక్షించబడినవి).'
            : 'Access restricted to authorised people only: Documents are stored in a private bucket protected by Row-Level Security so only you and authorised portal staff can view them.'}
        </p>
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

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5 space-y-6">
          <form onSubmit={handleUpload} className="border-y border-hairline py-5 space-y-4">
            <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
              <Upload className="w-4 h-4 text-kumkum" aria-hidden="true" />
              <span>{isTe ? 'కొత్త డాక్యుమెంట్ అప్‌లోడ్' : 'Upload a document'}</span>
            </h2>

            {formErr && (
              <p role="alert" className="text-xs font-medium text-kumkum bg-kumkum-soft px-3 py-2 rounded">
                {formErr}
              </p>
            )}

            <div>
              <label htmlFor="doc-event" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'ఈవెంట్' : 'Event'}
              </label>
              <select
                id="doc-event"
                value={resolvedUploadEvent}
                onChange={(e) => setTargetEventId(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-title" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'డాక్యుమెంట్ పేరు' : 'Document title'} *
              </label>
              <input
                id="doc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isTe ? 'ఉదా: అడ్వాన్స్ రసీదు' : 'e.g. Advance Payment Receipt'}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="doc-cat" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'వర్గం' : 'Category'}
              </label>
              <select
                id="doc-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                {(Object.keys(CATEGORY_LABELS) as DocumentCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-file" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'ఫైల్ ఎంచుకోండి (PDF, JPG, PNG, TXT)' : 'Select file (PDF, JPG, PNG, TXT)'}
              </label>
              <input
                ref={fileRef}
                id="doc-file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0])}
                className="w-full text-xs text-ink-muted file:mr-3 file:rounded-md file:border file:border-hairline-strong file:bg-warm-band file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink file:cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || events.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-4 py-2.5 text-sm font-heading font-bold cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>
                {uploading
                  ? isTe
                    ? 'అప్‌లోడ్ అవుతోంది…'
                    : 'Uploading…'
                  : isTe
                    ? 'అప్‌లోడ్ చేయండి'
                    : 'Save document'}
              </span>
            </button>
          </form>

          <div>
            <h2 className="font-heading text-base font-semibold text-ink mb-2">
              {isTe ? 'డాక్యుమెంట్ చెక్‌లిస్ట్ (సూచనాత్మకం)' : 'Document checklist (placeholder)'}
            </h2>
            <ul className="divide-y divide-hairline border-y border-hairline text-xs sm:text-sm">
              {CHECKLIST_PLACEHOLDERS.map((item) => {
                const uploaded = documents.some((d) => d.category === item.category);
                return (
                  <li key={item.key} className="py-2.5 flex items-start gap-2.5">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        uploaded ? 'text-mango' : 'text-hairline-strong'
                      }`}
                      aria-hidden="true"
                    />
                    <span className={uploaded ? 'text-ink font-medium' : 'text-ink-muted'}>
                      {isTe ? item.te : item.en}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold text-ink">
              {isTe ? 'మీ డాక్యుమెంట్లు' : 'Stored documents'} ({filteredDocs.length})
            </h2>
            <select
              aria-label={isTe ? 'ఈవెంట్ ద్వారా ఫిల్టర్' : 'Filter by event'}
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-md border border-hairline-strong bg-canvas px-3 py-1.5 text-xs font-medium text-ink"
            >
              <option value="all">{isTe ? 'అన్ని ఈవెంట్లు' : 'All events'}</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          {filteredDocs.length === 0 ? (
            <EmptyState
              icon={<FolderLock className="w-5 h-5" aria-hidden="true" />}
              title={isTe ? 'ఇంకా డాక్యుమెంట్లు లేవు' : 'No documents uploaded yet'}
              body={
                isTe
                  ? 'రసీదులు, చెక్‌లిస్ట్ లేదా NOCలను ఇక్కడ అప్‌లోడ్ చేసి సురక్షితంగా ఉంచండి.'
                  : 'Upload checklists, offline receipts, or NOC files on the left to keep everything together.'
              }
            />
          ) : (
            <ul className="divide-y divide-hairline border-y border-hairline">
              {filteredDocs.map((doc) => {
                const ev = events.find((e) => e.id === doc.eventId);
                return (
                  <li key={doc.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-turmeric-soft border border-turmeric/70 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-ink" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-semibold text-ink truncate">
                          {doc.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-muted">
                          <span className="rounded bg-warm-band px-1.5 py-0.5 font-medium text-ink">
                            {CATEGORY_LABELS[doc.category][lang]}
                          </span>
                          <span>{formatBytes(doc.sizeBytes)}</span>
                          <span>{formatDate(doc.createdAt, lang)}</span>
                          {ev && <span className="truncate">{ev.title}</span>}
                          {doc.isSample && (
                            <span className="text-ink-subtle">({isTe ? 'నమూనా' : 'Sample'})</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => downloadDocument(doc)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-canvas hover:bg-warm-band px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-mango" aria-hidden="true" />
                        <span>{isTe ? 'డౌన్‌లోడ్' : 'Download'}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={isTe ? 'తొలగించు' : 'Delete document'}
                        onClick={() => deleteDocument(doc.id)}
                        className="inline-flex items-center justify-center rounded-md border border-kumkum/30 bg-canvas hover:bg-kumkum-soft p-1.5 text-kumkum cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
