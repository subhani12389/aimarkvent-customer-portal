import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Save,
  Send,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ExecutivePageHeader } from '../components/layout/ExecutivePageHeader';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import {
  DIVISION_LABELS,
  EVENT_CHARACTERISTICS,
  EVENT_TYPES,
  getEventTypeLabel,
  getMandalLabel,
  getServiceLabel,
  NTR_DISTRICT_MANDALS,
  SERVICE_CATALOG,
} from '../lib/constants';
import { formatDate, formatINR } from '../lib/format';
import { suggestPotentialDepartments } from '../lib/permissionRouter';
import type { EventCharacteristicId, ServiceId, VenueSetting } from '../types';

export const BookEventPage: React.FC = () => {
  const { t, lang } = useLang();
  const { events, saveEvent } = useData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const repeatId = params.get('repeat');

  const existingDraft = useMemo(
    () => (editId ? events.find((e) => e.id === editId && e.status === 'draft') : undefined),
    [editId, events]
  );

  const repeatSource = useMemo(
    () => (!existingDraft && repeatId ? events.find((e) => e.id === repeatId) : undefined),
    [existingDraft, events, repeatId]
  );

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<string>('wedding');
  const [eventDate, setEventDate] = useState('');
  const [eventEndDate, setEventEndDate] = useState('');
  const [mandal, setMandal] = useState('vijayawada');
  const [locality, setLocality] = useState('');
  const [venueSetting, setVenueSetting] = useState<VenueSetting>('indoor');
  const [venueName, setVenueName] = useState('');
  const [guestCount, setGuestCount] = useState<number>(150);
  const [characteristics, setCharacteristics] = useState<EventCharacteristicId[]>([]);
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>(['venue', 'decor', 'catering']);
  const [serviceBudgets, setServiceBudgets] = useState<Partial<Record<ServiceId, number>>>({
    venue: 60000,
    decor: 40000,
    catering: 85000,
  });
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const src = existingDraft || repeatSource;
    if (!src) return;
    setTitle(repeatSource ? `${src.title} (Repeat)` : src.title);
    setEventType(src.eventType);
    setEventDate(repeatSource ? '' : src.eventDate);
    setEventEndDate(repeatSource ? '' : src.eventEndDate || '');
    setMandal(src.mandal);
    setLocality(src.locality);
    setVenueSetting(src.venueSetting);
    setVenueName(src.venueName || '');
    setGuestCount(src.guestCount);
    setCharacteristics(src.characteristics ?? []);
    setSelectedServices(src.selectedServices);
    setServiceBudgets(src.serviceBudgets);
    setNotes(src.notes || '');
  }, [existingDraft, repeatSource]);

  const totalPlannedBudget = useMemo(
    () =>
      selectedServices.reduce(
        (sum, id) => sum + (Number(serviceBudgets[id]) || 0),
        0
      ),
    [selectedServices, serviceBudgets]
  );

  const toggleCharacteristic = (id: EventCharacteristicId) => {
    setCharacteristics((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const previewDepartments = useMemo(
    () =>
      suggestPotentialDepartments({
        guestCount: Math.max(1, Number(guestCount) || 1),
        venueSetting,
        eventType,
        selectedServices,
        characteristics,
      }),
    [characteristics, eventType, guestCount, selectedServices, venueSetting]
  );

  const toggleService = (id: ServiceId) => {
    setSelectedServices((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      const suggested = SERVICE_CATALOG.find((s) => s.id === id)?.suggestedBudget ?? 20000;
      setServiceBudgets((b) => ({ ...b, [id]: b[id] ?? suggested }));
      return [...prev, id];
    });
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (title.trim().length < 3) return t.book.validationTitle;
      if (!eventDate) return t.book.validationDate;
    }
    if (targetStep === 1) {
      if (locality.trim().length < 2) return t.book.validationLocality;
      if (!guestCount || guestCount < 1) return t.book.validationGuests;
    }
    if (targetStep === 2) {
      if (selectedServices.length === 0) return t.book.noServicesSelected;
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSave = async (status: 'draft' | 'submitted') => {
    setError(null);
    if (status === 'submitted') {
      for (const s of [0, 1, 2]) {
        const err = validateStep(s);
        if (err) {
          setStep(s);
          setError(err);
          return;
        }
      }
    } else if (title.trim().length < 2) {
      setStep(0);
      setError(t.book.validationTitle);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveEvent({
        id: existingDraft?.id,
        title: title.trim(),
        eventType,
        eventDate: eventDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        eventEndDate: eventEndDate || undefined,
        mandal,
        locality: locality.trim() || getMandalLabel(mandal, 'en'),
        venueSetting,
        venueName: venueName.trim() || undefined,
        guestCount: Math.max(1, Number(guestCount) || 1),
        characteristics,
        selectedServices,
        serviceBudgets,
        totalPlannedBudget,
        notes: notes.trim() || undefined,
        status,
      });
      navigate(`/events?event=${encodeURIComponent(saved.id)}&notice=${status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const settingLabel = (s: VenueSetting) =>
    s === 'indoor' ? t.book.indoor : s === 'outdoor' ? t.book.outdoor : t.book.both;

  return (
    <div className="max-w-3xl">
      <ExecutivePageHeader
        title={t.book.pageTitle}
        subtitle={t.book.pageSubtitle}
        className="mb-6"
        badge={
          existingDraft ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A120A] bg-turmeric px-2.5 py-1 rounded-full">
              {t.book.editingDraftNote} {existingDraft.referenceCode}
            </p>
          ) : undefined
        }
      />

      {/* Clear Enquiry vs Confirmed Booking Notice */}
      <div className="mb-7 border-l-4 border-marigold bg-marigold-soft/75 px-4 py-3.5 flex items-start gap-3">
        <Info className="w-5 h-5 text-ink shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-heading font-semibold text-ink">{t.book.enquiryNoticeTitle}</p>
          <p className="text-ink-muted mt-0.5 leading-relaxed">{t.book.enquiryNoticeBody}</p>
        </div>
      </div>

      {/* Mobile-only helpful swipe hint */}
      <p className="sm:hidden text-[11px] text-ink-subtle mb-1.5">Swipe steps to view all 5 →</p>
      {/* Calm Horizontal Step Indicator */}
      <ol aria-label="Form steps" className="no-scrollbar mb-8 flex items-center gap-2 overflow-x-auto pb-2 border-b border-hairline">
        {t.book.steps.map((label, idx) => {
          const done = idx < step;
          const active = idx === step;
          return (
            <li key={label} className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (idx <= step) {
                    setError(null);
                    setStep(idx);
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-marigold text-ink'
                    : done
                      ? 'bg-mango-soft text-mango hover:bg-mango-soft/80'
                      : 'text-ink-subtle cursor-default'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                    active
                      ? 'bg-ink text-canvas'
                      : done
                        ? 'bg-mango text-canvas'
                        : 'border border-hairline-strong text-ink-subtle'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" aria-hidden="true" /> : idx + 1}
                </span>
                <span>{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {error && (
        <div
          role="alert"
          className="mb-5 border-l-4 border-kumkum bg-kumkum-soft px-4 py-3 text-sm font-medium text-kumkum flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Step Content (open, unboxed editorial form) */}
      <div className="space-y-6">
        {step === 0 && (
          <>
            <div>
              <label htmlFor="ev-title" className="block text-sm font-semibold text-ink mb-1.5">
                {t.book.titleLabel} *
              </label>
              <input
                id="ev-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.book.titlePlaceholder}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
              />
            </div>

            <div>
              <label htmlFor="ev-type" className="block text-sm font-semibold text-ink mb-1.5">
                {t.book.eventTypeLabel} *
              </label>
              <select
                id="ev-type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et.id} value={et.id}>
                    {et[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ev-date" className="block text-sm font-semibold text-ink mb-1.5">
                  {t.book.dateLabel} *
                </label>
                <input
                  id="ev-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="ev-end-date" className="block text-sm font-semibold text-ink mb-1.5">
                  {t.book.endDateLabel}
                </label>
                <input
                  id="ev-end-date"
                  type="date"
                  min={eventDate || undefined}
                  value={eventEndDate}
                  onChange={(e) => setEventEndDate(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ev-mandal" className="block text-sm font-semibold text-ink mb-1.5">
                  {t.book.mandalLabel} *
                </label>
                <select
                  id="ev-mandal"
                  value={mandal}
                  onChange={(e) => setMandal(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink"
                >
                  {(['vijayawada', 'nandigama', 'tiruvuru'] as const).map((div) => (
                    <optgroup key={div} label={DIVISION_LABELS[div][lang]}>
                      {NTR_DISTRICT_MANDALS.filter((m) => m.division === div).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m[lang]}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ev-guests" className="block text-sm font-semibold text-ink mb-1.5">
                  {t.book.guestsLabel} *
                </label>
                <input
                  id="ev-guests"
                  type="number"
                  min={1}
                  max={10000}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ev-locality" className="block text-sm font-semibold text-ink mb-1.5">
                {t.book.localityLabel} *
              </label>
              <input
                id="ev-locality"
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder={t.book.localityPlaceholder}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
              />
            </div>

            <fieldset>
              <legend className="text-sm font-semibold text-ink mb-2">{t.book.settingLabel}</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['indoor', 'outdoor', 'both'] as VenueSetting[]).map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                      venueSetting === opt
                        ? 'border-mango bg-mango-soft text-mango font-semibold'
                        : 'border-hairline-strong bg-canvas text-ink hover:bg-warm-band/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="venueSetting"
                      value={opt}
                      checked={venueSetting === opt}
                      onChange={() => setVenueSetting(opt)}
                      className="accent-mango"
                    />
                    <span>{settingLabel(opt)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="pt-2">
              <legend className="text-sm font-semibold text-ink mb-1">
                {lang === 'te'
                  ? 'ఈవెంట్ లక్షణాలు (ప్రాథమిక అనుమతుల జాబితా కోసం — ఐచ్ఛికం)'
                  : 'Extra details (helps list offices to check)'}
              </legend>
              <p className="text-xs text-ink-muted mb-2.5">
                {lang === 'te'
                  ? 'మీ ఎంపికల ఆధారంగా సంప్రదించాల్సిన ప్రాథమిక శాఖలను మాత్రమే సూచిస్తాము.'
                  : 'Shows offices you may need to ask. Always check rules directly.'}
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {EVENT_CHARACTERISTICS.map((ch) => {
                  const checked = characteristics.includes(ch.id);
                  return (
                    <label
                      key={ch.id}
                      className={`flex items-start gap-2.5 rounded-md border px-3 py-2 text-xs sm:text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-mango bg-mango-soft/60 text-ink font-semibold'
                          : 'border-hairline bg-canvas text-ink-muted hover:bg-warm-band/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCharacteristic(ch.id)}
                        className="mt-0.5 h-4 w-4 accent-mango rounded shrink-0"
                      />
                      <span>{ch[lang]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="ev-venue" className="block text-sm font-semibold text-ink mb-1.5">
                {t.book.venueNameLabel}
              </label>
              <input
                id="ev-venue"
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder={t.book.venueNamePlaceholder}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
              />
            </div>

            <p className="text-xs text-ink-muted bg-warm-band/70 border-l-2 border-hairline-strong px-3 py-2">
              {t.book.permissionPlaceholderNote}
            </p>
          </>
        )}

        {step === 2 && (
          <div>
            <h2 className="font-heading text-lg font-semibold text-ink">
              {t.book.servicesHeading}
            </h2>
            <p className="text-sm text-ink-muted mt-0.5 mb-4">{t.book.servicesHint}</p>

            <div className="divide-y divide-hairline border-y border-hairline">
              {SERVICE_CATALOG.map((svc) => {
                const checked = selectedServices.includes(svc.id);
                return (
                  <label
                    key={svc.id}
                    className={`flex items-center justify-between gap-4 py-3.5 px-2 cursor-pointer transition-colors ${
                      checked ? 'bg-mango-soft/45' : 'hover:bg-warm-band/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(svc.id)}
                        className="h-4 w-4 accent-mango rounded"
                      />
                      <span className={`text-sm ${checked ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                        {svc[lang]}
                      </span>
                    </div>
                    <span className="text-xs text-ink-subtle tabular-nums shrink-0">
                      ~{formatINR(svc.suggestedBudget)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-heading text-lg font-semibold text-ink">
                {t.book.budgetHeading}
              </h2>
              <p className="text-sm text-ink-muted mt-0.5">{t.book.budgetHint}</p>
            </div>

            <div className="divide-y divide-hairline border-y border-hairline">
              {selectedServices.map((svcId) => (
                <div
                  key={svcId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <label
                    htmlFor={`budget-${svcId}`}
                    className="text-sm font-medium text-ink"
                  >
                    {getServiceLabel(svcId, lang)}
                  </label>
                  <div className="flex items-center w-full sm:w-48">
                    <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-hairline-strong bg-warm-band text-sm font-semibold text-ink-muted">
                      ₹
                    </span>
                    <input
                      id={`budget-${svcId}`}
                      type="number"
                      min={0}
                      step={1000}
                      value={serviceBudgets[svcId] ?? ''}
                      onChange={(e) =>
                        setServiceBudgets((prev) => ({
                          ...prev,
                          [svcId]: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-r-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink tabular-nums text-right"
                    />
                  </div>
                </div>
              ))}
              <div className="py-4 flex items-center justify-between bg-warm-band/55 px-2">
                <span className="font-heading font-semibold text-ink">
                  {t.book.totalBudgetLabel}
                </span>
                <span className="font-heading text-xl font-bold text-ink tabular-nums">
                  {formatINR(totalPlannedBudget)}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="ev-notes" className="block text-sm font-semibold text-ink mb-1.5">
                {t.book.notesLabel}
              </label>
              <textarea
                id="ev-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.book.notesPlaceholder}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h2 className="font-heading text-lg font-semibold text-ink">
              {t.book.reviewChecklistTitle}
            </h2>

            <dl className="divide-y divide-hairline border-y border-hairline text-sm">
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.book.titleLabel}</dt>
                <dd className="sm:col-span-2 font-semibold text-ink">{title}</dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.book.eventTypeLabel}</dt>
                <dd className="sm:col-span-2 text-ink">{getEventTypeLabel(eventType, lang)}</dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.book.dateLabel}</dt>
                <dd className="sm:col-span-2 text-ink">
                  {formatDate(eventDate, lang)}
                  {eventEndDate ? ` – ${formatDate(eventEndDate, lang)}` : ''}
                </dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.eventDetails.locationLabel}</dt>
                <dd className="sm:col-span-2 text-ink">
                  {locality}, {getMandalLabel(mandal, lang)} · {settingLabel(venueSetting)}
                  {venueName ? ` (${venueName})` : ''}
                </dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.eventDetails.guestsLabel}</dt>
                <dd className="sm:col-span-2 text-ink tabular-nums">{guestCount}</dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.eventDetails.servicesLabel}</dt>
                <dd className="sm:col-span-2 flex flex-wrap gap-1.5">
                  {selectedServices.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-warm-band px-2.5 py-0.5 text-xs font-medium text-ink"
                    >
                      {getServiceLabel(s, lang)}
                      {serviceBudgets[s] ? ` (${formatINR(serviceBudgets[s])})` : ''}
                    </span>
                  ))}
                </dd>
              </div>
              <div className="py-3 grid sm:grid-cols-3 gap-1">
                <dt className="text-ink-muted font-medium">{t.book.totalBudgetLabel}</dt>
                <dd className="sm:col-span-2 font-heading text-lg font-bold text-ink tabular-nums">
                  {formatINR(totalPlannedBudget)}
                </dd>
              </div>
              {notes.trim() && (
                <div className="py-3 grid sm:grid-cols-3 gap-1">
                  <dt className="text-ink-muted font-medium">{t.book.notesLabel}</dt>
                  <dd className="sm:col-span-2 text-ink-muted whitespace-pre-line">{notes}</dd>
                </div>
              )}
            </dl>

            {/* Live Preliminary Department-Routing Preview (PDF §5.2 & §7.4) */}
            <div className="border-l-4 border-turmeric bg-turmeric-soft/75 px-4 py-3.5 space-y-2">
              <p className="font-heading text-sm font-bold text-ink">
                {lang === 'te'
                  ? `సంప్రదించాల్సిన ప్రాథమిక శాఖల సూచన (${previewDepartments.length})`
                  : `Offices you may need to check with (${previewDepartments.length})`}
              </p>
              <ul className="space-y-1 text-xs text-ink">
                {previewDepartments.map((d) => (
                  <li key={d.key} className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{lang === 'te' ? d.departmentTe : d.departmentEn}</span>
                    <span className="rounded bg-canvas/80 px-1.5 py-0.5 text-[10px] text-ink-muted">
                      {d.triggeredBy}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {lang === 'te'
                  ? 'ఈ పోర్టల్ దరఖాస్తులను సిద్ధం చేయడానికి మరియు ట్రాక్ చేయడానికి మాత్రమే సహాయపడుతుంది. ఆమోదం కేవలం సమర్థ అధికారులచే మాత్రమే ఇవ్వబడుతుంది.'
                  : 'The portal helps prepare and track applications. Approval is given only by the competent authority. Confirm requirements with each department.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation & Save Draft / Submit */}
      <div className="mt-8 pt-5 border-t border-hairline flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-warm-band transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.back}</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-warm-band transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{t.book.saveDraftBtn}</span>
          </button>
        </div>

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-6 py-2.5 text-sm font-heading font-bold cursor-pointer"
          >
            <span>{t.next}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('submitted')}
            className="inline-flex items-center justify-center gap-2 rounded-md toran-btn-primary px-6 py-2.5 text-sm font-heading font-bold cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t.book.submitEnquiryBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
};
