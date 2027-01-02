import React from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  FileSpreadsheet,
  Send,
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext';
import type { EventStatus } from '../../types';

interface GarlandTimelineProps {
  status: EventStatus;
  compact?: boolean;
}

const STAGES: Array<{
  key: 'submitted' | 'quotes_received' | 'confirmed' | 'completed';
  step: string;
  Icon: React.ElementType;
  hintEn: string;
  hintTe: string;
}> = [
  {
    key: 'submitted',
    step: '01',
    Icon: Send,
    hintEn: 'Request shared',
    hintTe: 'అభ్యర్థన పంపబడింది',
  },
  {
    key: 'quotes_received',
    step: '02',
    Icon: FileSpreadsheet,
    hintEn: 'Compare quotes',
    hintTe: 'కొటేషన్ల పోలిక',
  },
  {
    key: 'confirmed',
    step: '03',
    Icon: CheckCircle2,
    hintEn: 'Vendor locked',
    hintTe: 'వెండర్ ఖరారు',
  },
  {
    key: 'completed',
    step: '04',
    Icon: Award,
    hintEn: 'Event wrapped',
    hintTe: 'వేడుక పూర్తి',
  },
];

function getStageIndex(status: EventStatus): number {
  switch (status) {
    case 'draft':
    case 'cancelled':
      return -1;
    case 'submitted':
      return 0;
    case 'quotes_received':
      return 1;
    case 'confirmed':
      return 2;
    case 'completed':
      return 3;
  }
}

/**
 * Architectural Event Progress Tracker — replaces the floral garland with a
 * crisp geometric milestone rail, percentage bar, and bilingual step cards.
 */
export const GarlandTimeline: React.FC<GarlandTimelineProps> = ({ status, compact = false }) => {
  const { t, lang } = useLang();
  const activeIdx = getStageIndex(status);
  const completedCount =
    status === 'completed' ? 4 : activeIdx < 0 ? 0 : activeIdx + 1;
  const pct = Math.round((completedCount / 4) * 100);
  const fillPct =
    activeIdx < 0
      ? 0
      : status === 'completed'
        ? 100
        : Math.round((activeIdx / 3) * 100);

  return (
    <section aria-label={t.timeline.heading} className={compact ? 'py-2' : 'py-5'}>
      {!compact && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">
              {t.timeline.heading}
            </h2>
            <p className="text-sm text-ink-muted">{t.timeline.subheading}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-24 h-1.5 rounded-full bg-hairline overflow-hidden" aria-hidden="true">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    background: 'linear-gradient(90deg, #142B59 0%, #1F6B45 55%, #F28C0F 100%)',
                  }}
                />
              </div>
              <span className="text-xs font-bold text-ink tabular-nums">{pct}%</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-hairline-strong px-3 py-1 text-xs font-bold text-[#142B59] tabular-nums shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-marigold" aria-hidden="true" />
              {lang === 'te'
                ? `${completedCount} / 4 దశలు`
                : `Stage ${completedCount} of 4`}
            </span>
          </div>
        </div>
      )}

      {/* Desktop horizontal precision rail */}
      <div className="hidden sm:block pt-2">
        <div className="relative">
          {/* Background track centered across node row */}
          <div
            className="absolute top-[22px] left-[12.5%] right-[12.5%] h-[3px] rounded-full bg-hairline"
            aria-hidden="true"
          />
          {/* Active solid progress track */}
          <div
            className="absolute top-[22px] left-[12.5%] h-[3px] rounded-full transition-all duration-500"
            style={{
              width: `${fillPct * 0.75}%`,
              background: 'linear-gradient(90deg, #1F6B45 0%, #142B59 65%, #F28C0F 100%)',
            }}
            aria-hidden="true"
          />

          <ol className="relative grid grid-cols-4 gap-3">
            {STAGES.map((stage, idx) => {
              const isDone = activeIdx >= 0 && (idx < activeIdx || status === 'completed');
              const isCurrent = activeIdx >= 0 && idx === activeIdx && status !== 'completed';
              const StageIcon = stage.Icon;

              return (
                <li key={stage.key} className="flex flex-col items-center text-center">
                  {/* Geometric milestone node */}
                  <div className="relative mb-3">
                    {isCurrent && (
                      <span
                        className="marigold-current-halo absolute -inset-2 rounded-2xl bg-marigold/35"
                        aria-hidden="true"
                      />
                    )}
                    <div
                      className={`relative w-11 h-11 rounded-xl flex items-center justify-center border-2 transition-colors ${
                        isDone
                          ? 'bg-mango border-mango text-white shadow-xs'
                          : isCurrent
                            ? 'bg-[#142B59] border-marigold text-white shadow-md'
                            : 'bg-surface border-hairline-strong text-ink-subtle'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
                      ) : isCurrent ? (
                        <StageIcon className="w-5 h-5 text-turmeric" aria-hidden="true" />
                      ) : (
                        <span className="font-heading text-xs font-bold tabular-nums">
                          {stage.step}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean milestone card below node */}
                  <div
                    className={`w-full rounded-xl px-3 py-2.5 border transition-colors ${
                      isDone
                        ? 'bg-mango-soft/45 border-mango/30'
                        : isCurrent
                          ? 'bg-surface border-marigold shadow-xs ring-1 ring-marigold/20'
                          : 'bg-surface/60 border-hairline'
                    }`}
                  >
                    <p
                      className={`font-heading text-sm font-bold leading-snug ${
                        isDone || isCurrent ? 'text-ink' : 'text-ink-subtle'
                      }`}
                    >
                      {t.timeline.stages[stage.key]}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                      {lang === 'te' ? stage.hintTe : stage.hintEn}
                    </p>
                    <div className="mt-1.5 flex items-center justify-center gap-1 text-[10.5px] font-semibold">
                      {isDone ? (
                        <>
                          <Check className="w-3 h-3 text-mango shrink-0" aria-hidden="true" />
                          <span className="text-mango">{t.timeline.stateDone}</span>
                        </>
                      ) : isCurrent ? (
                        <>
                          <Clock className="w-3 h-3 text-marigold-deep shrink-0" aria-hidden="true" />
                          <span className="text-[#142B59]">{t.timeline.stateCurrent}</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-2.5 h-2.5 text-ink-subtle shrink-0" aria-hidden="true" />
                          <span className="text-ink-subtle">{t.timeline.stateUpcoming}</span>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Mobile vertical architectural rail */}
      <ol className="sm:hidden relative space-y-3 pl-2">
        <span
          className="absolute left-[25px] top-4 bottom-4 w-[2px] bg-hairline"
          aria-hidden="true"
        />
        {STAGES.map((stage, idx) => {
          const isDone = activeIdx >= 0 && (idx < activeIdx || status === 'completed');
          const isCurrent = activeIdx >= 0 && idx === activeIdx && status !== 'completed';
          const StageIcon = stage.Icon;

          return (
            <li key={stage.key} className="relative flex items-start gap-3">
              <div
                className={`relative z-10 w-9 h-9 rounded-lg flex items-center justify-center border-2 shrink-0 ${
                  isDone
                    ? 'bg-mango border-mango text-white'
                    : isCurrent
                      ? 'bg-[#142B59] border-marigold text-turmeric shadow-xs'
                      : 'bg-surface border-hairline-strong text-ink-subtle'
                }`}
              >
                {isDone ? (
                  <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
                ) : isCurrent ? (
                  <StageIcon className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <span className="font-heading text-[11px] font-bold tabular-nums">
                    {stage.step}
                  </span>
                )}
              </div>

              <div
                className={`flex-1 min-w-0 rounded-xl px-3.5 py-2.5 border ${
                  isDone
                    ? 'bg-mango-soft/45 border-mango/30'
                    : isCurrent
                      ? 'bg-surface border-marigold shadow-xs'
                      : 'bg-surface/70 border-hairline'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`font-heading text-sm font-bold truncate ${
                      isDone || isCurrent ? 'text-ink' : 'text-ink-subtle'
                    }`}
                  >
                    {t.timeline.stages[stage.key]}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] font-semibold shrink-0 ${
                      isDone
                        ? 'text-mango'
                        : isCurrent
                          ? 'text-[#142B59]'
                          : 'text-ink-subtle'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3 h-3" aria-hidden="true" />
                    ) : isCurrent ? (
                      <Clock className="w-3 h-3 text-marigold-deep" aria-hidden="true" />
                    ) : (
                      <Circle className="w-2.5 h-2.5" aria-hidden="true" />
                    )}
                    {isDone
                      ? t.timeline.stateDone
                      : isCurrent
                        ? t.timeline.stateCurrent
                        : t.timeline.stateUpcoming}
                  </span>
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  {lang === 'te' ? stage.hintTe : stage.hintEn}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {status === 'draft' && (
        <p className="mt-3 text-sm text-ink-muted bg-turmeric-soft border-l-4 border-turmeric px-3.5 py-2 rounded-r">
          {t.timeline.draftNote}
        </p>
      )}
      {status === 'cancelled' && (
        <p className="mt-3 text-sm text-kumkum bg-kumkum-soft border-l-4 border-kumkum px-3.5 py-2 rounded-r">
          {t.timeline.cancelledNote}
        </p>
      )}
    </section>
  );
};
