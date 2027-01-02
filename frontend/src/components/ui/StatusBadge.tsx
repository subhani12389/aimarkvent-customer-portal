import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  MessageSquareMore,
  Send,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext';
import type {
  ChangeRequestStatus,
  EventStatus,
  PaymentStatus,
  PermissionStatus,
  QuotationStatus,
  TicketStatus,
  VerificationStatus,
} from '../../types';

interface BadgeProps {
  className?: string;
}

/**
 * Always pairs status colour + icon + word.
 * Never uses turmeric yellow (#F6C21C) as text — always uses dark ink #24180F on turmeric tints.
 */
export const EventStatusBadge: React.FC<{ status: EventStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { t } = useLang();

  const config: Record<EventStatus, { cls: string; Icon: React.ElementType; label: string }> = {
    draft: {
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: FileEdit,
      label: t.status.draft,
    },
    submitted: {
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: Send,
      label: t.status.submitted,
    },
    quotes_received: {
      cls: 'bg-turmeric/35 text-ink border-marigold-deep',
      Icon: Clock,
      label: t.status.quotes_received,
    },
    confirmed: {
      cls: 'bg-mango-soft text-mango border-mango/50',
      Icon: CheckCircle2,
      label: t.status.confirmed,
    },
    completed: {
      cls: 'bg-mango text-canvas border-mango',
      Icon: Sparkles,
      label: t.status.completed,
    },
    cancelled: {
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/40',
      Icon: XCircle,
      label: t.status.cancelled,
    },
  };

  const { cls, Icon, label } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const QuotationStatusBadge: React.FC<{ status: QuotationStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { t } = useLang();

  const config: Record<QuotationStatus, { cls: string; Icon: React.ElementType; label: string }> = {
    pending: {
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: Clock,
      label: t.status.pending,
    },
    accepted: {
      cls: 'bg-mango-soft text-mango border-mango/50',
      Icon: CheckCircle2,
      label: t.status.accepted,
    },
    rejected: {
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/40',
      Icon: XCircle,
      label: t.status.rejected,
    },
    changes_requested: {
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: MessageSquareMore,
      label: t.status.changes_requested,
    },
  };

  const { cls, Icon, label } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const VerificationBadge: React.FC<{ status: VerificationStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { t } = useLang();

  const config: Record<VerificationStatus, { cls: string; Icon: React.ElementType; label: string }> = {
    verified: {
      cls: 'bg-mango-soft text-mango border-mango/40',
      Icon: ShieldCheck,
      label: t.status.verified,
    },
    pending: {
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: ShieldAlert,
      label: t.status.verification_pending,
    },
    rejected: {
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/40',
      Icon: AlertCircle,
      label: t.status.verification_rejected,
    },
  };

  const { cls, Icon, label } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const ChangeRequestBadge: React.FC<{ status: ChangeRequestStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { t } = useLang();

  const config: Record<ChangeRequestStatus, { cls: string; Icon: React.ElementType; label: string }> = {
    open: {
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: Clock,
      label: t.status.open,
    },
    acknowledged: {
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: MessageSquareMore,
      label: t.status.acknowledged,
    },
    resolved: {
      cls: 'bg-mango-soft text-mango border-mango/40',
      Icon: CheckCircle2,
      label: t.status.resolved,
    },
  };

  const { cls, Icon, label } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const PermissionStatusBadge: React.FC<{ status: PermissionStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { lang } = useLang();

  const labels: Record<PermissionStatus, { en: string; te: string; cls: string; Icon: React.ElementType }> = {
    not_started: {
      en: 'Not started',
      te: 'ప్రారంభం కాలేదు',
      cls: 'bg-warm-band text-ink-muted border-hairline-strong',
      Icon: Clock,
    },
    preparing: {
      en: 'Preparing',
      te: 'సిద్ధం చేస్తున్నాం',
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: FileEdit,
    },
    submitted: {
      en: 'Submitted',
      te: 'సమర్పించబడింది',
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: Send,
    },
    clarification_needed: {
      en: 'More details needed',
      te: 'వివరణ అవసరం',
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/50',
      Icon: AlertCircle,
    },
    resubmitted: {
      en: 'Sent again',
      te: 'మళ్లీ సమర్పించబడింది',
      cls: 'bg-turmeric-soft text-ink border-marigold',
      Icon: Send,
    },
    approved: {
      en: 'Approved',
      te: 'ఆమోదించబడింది',
      cls: 'bg-mango-soft text-mango border-mango/45',
      Icon: CheckCircle2,
    },
    rejected: {
      en: 'Rejected',
      te: 'తిరస్కరించబడింది',
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/50',
      Icon: XCircle,
    },
  };

  const { en, te, cls, Icon } = labels[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{lang === 'te' ? te : en}</span>
    </span>
  );
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { lang } = useLang();

  const labels: Record<PaymentStatus, { en: string; te: string; cls: string; Icon: React.ElementType }> = {
    pending: {
      en: 'Pending',
      te: 'పెండింగ్‌లో ఉంది',
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: Clock,
    },
    partially_paid: {
      en: 'Partially paid',
      te: 'కొంత చెల్లించబడింది',
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: Clock,
    },
    paid: {
      en: 'Paid',
      te: 'చెల్లించబడింది',
      cls: 'bg-mango-soft text-mango border-mango/45',
      Icon: CheckCircle2,
    },
    refund_pending: {
      en: 'Refund pending',
      te: 'రీఫండ్ పెండింగ్',
      cls: 'bg-kumkum-soft text-kumkum border-kumkum/45',
      Icon: AlertCircle,
    },
    refunded: {
      en: 'Refunded',
      te: 'రీఫండ్ అయింది',
      cls: 'bg-mango-soft text-mango border-mango/45',
      Icon: CheckCircle2,
    },
  };

  const { en, te, cls, Icon } = labels[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{lang === 'te' ? te : en}</span>
    </span>
  );
};

export const TicketStatusBadge: React.FC<{ status: TicketStatus } & BadgeProps> = ({
  status,
  className = '',
}) => {
  const { lang } = useLang();

  const labels: Record<TicketStatus, { en: string; te: string; cls: string; Icon: React.ElementType }> = {
    open: {
      en: 'Open',
      te: 'తెరిచి ఉంది',
      cls: 'bg-turmeric-soft text-ink border-turmeric',
      Icon: Clock,
    },
    in_review: {
      en: 'Checking',
      te: 'పరిశీలనలో ఉంది',
      cls: 'bg-marigold-soft text-ink border-marigold',
      Icon: MessageSquareMore,
    },
    resolved: {
      en: 'Fixed',
      te: 'పరిష్కరించబడింది',
      cls: 'bg-mango-soft text-mango border-mango/45',
      Icon: CheckCircle2,
    },
  };

  const { en, te, cls, Icon } = labels[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{lang === 'te' ? te : en}</span>
    </span>
  );
};
