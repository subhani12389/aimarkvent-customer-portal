import React, { useEffect } from 'react';
import { Bell, CheckCheck, FileSpreadsheet, Info, MessageSquareMore, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useLang } from '../../i18n/LangContext';
import { formatRelativeTime } from '../../lib/format';
import { BrandLogo } from './BrandLogo';
import type { AppNotification } from '../../types';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

const NotifIcon: React.FC<{ type: AppNotification['type'] }> = ({ type }) => {
  switch (type) {
    case 'new_quotation':
      return <FileSpreadsheet className="w-4 h-4 text-ink" aria-hidden="true" />;
    case 'quote_action':
    case 'change_request':
      return <MessageSquareMore className="w-4 h-4 text-ink" aria-hidden="true" />;
    default:
      return <Info className="w-4 h-4 text-mango" aria-hidden="true" />;
  }
};

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ open, onClose }) => {
  const { t, lang } = useLang();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useData();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleOpen = async (n: AppNotification) => {
    await markNotificationRead(n.id);
    if (n.type === 'new_quotation' && n.eventId) {
      navigate(`/quotations?event=${encodeURIComponent(n.eventId)}`);
    } else if (n.type === 'permission_update') {
      navigate('/permissions');
    } else if (n.type === 'support_update') {
      navigate('/support');
    } else if (n.eventId) {
      navigate(`/events?event=${encodeURIComponent(n.eventId)}`);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.notifications}>
      <div className="fixed inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-sm bg-canvas border-l border-hairline shadow-xl flex flex-col h-full">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div className="flex items-center gap-2">
            <BrandLogo variant="watermark" className="py-0.5 px-1.5" />
            <Bell className="w-4 h-4 text-mango shrink-0" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-ink">{t.notifications}</h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-marigold px-2 py-0.5 text-xs font-bold text-ink">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-md p-1.5 text-ink-muted hover:bg-warm-band cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="border-b border-hairline px-5 py-2.5 flex justify-end bg-warm-band/40">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-mango hover:underline cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t.markAllRead}</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-hairline">
          {notifications.length === 0 ? (
            <p className="px-5 py-10 text-sm text-ink-muted text-center">{t.noNotifications}</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => handleOpen(n)}
                className={`w-full text-left px-5 py-4 hover:bg-warm-band/60 transition-colors flex gap-3 cursor-pointer ${
                  n.readAt ? 'bg-canvas' : 'bg-turmeric-soft/55'
                }`}
              >
                <div
                  className={`mt-0.5 w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                    n.readAt ? 'bg-warm-band' : 'bg-marigold/30'
                  }`}
                >
                  <NotifIcon type={n.type} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-heading text-sm font-semibold text-ink">
                      {lang === 'te' ? n.titleTe : n.titleEn}
                    </p>
                    {!n.readAt && (
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-marigold shrink-0" aria-label="Unread" />
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-muted leading-snug">
                    {lang === 'te' ? n.bodyTe : n.bodyEn}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">
                    {formatRelativeTime(n.createdAt, lang)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
