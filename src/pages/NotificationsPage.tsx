import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Loader2,
  MailOpen,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import type { AppNotification, NotificationType } from '../types/index.ts';

const TYPE_LABELS: Record<'all' | NotificationType, string> = {
  all: 'All',
  system: 'System',
  project: 'Projects',
  task: 'Tasks',
  document: 'Documents',
  template: 'Templates',
  account: 'Account',
};

export function NotificationsPage() {
  const { dir } = useI18n();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState<'all' | NotificationType>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (unreadOnly) qs.set('unreadOnly', 'true');
      if (typeFilter !== 'all') qs.set('type', typeFilter);
      const res = await authenticatedRequest<{
        data: { items: AppNotification[]; unreadCount: number };
      }>(`/notifications${qs.toString() ? `?${qs.toString()}` : ''}`);
      setItems(res.data.items ?? []);
      setUnreadCount(res.data.unreadCount ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, unreadOnly]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const toggleRead = async (n: AppNotification) => {
    try {
      const res = await authenticatedRequest<{ data: AppNotification }>(`/notifications/${n.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: !n.isRead }),
      });
      setItems((prev) => prev.map((row) => (row.id === n.id ? res.data : row)));
      setUnreadCount((prev) => (n.isRead ? prev + 1 : Math.max(0, prev - 1)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await authenticatedRequest('/notifications/mark-all-read', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark notifications read.');
    }
  };

  const handleDelete = async (id: number, wasUnread: boolean) => {
    try {
      await authenticatedRequest(`/notifications/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((n) => n.id !== id));
      if (wasUnread) setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete notification.');
    }
  };

  return (
    <div dir={dir} className="space-y-6 pb-12">
      <div className="flex flex-col gap-3 border-b border-[#DCE3EC] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            System alerts, project updates, upcoming research task reminders, document events, and account notices.{' '}
            <span className="tabular-nums font-medium text-[#10253F]">{unreadCount} unread</span>.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
        >
          <CheckCheck className="h-4 w-4" />
          <span>Mark all read</span>
        </Button>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TYPE_LABELS) as Array<'all' | NotificationType>).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                typeFilter === t
                  ? 'border-[#10253F] bg-[#10253F] text-white'
                  : 'border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]'
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155]">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="rounded border-[#CBD5E1]"
          />
          <span>Unread only</span>
        </label>
      </div>

      {loading ? (
        <div className="flex justify-center py-14 text-[#64748B]">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] p-12 text-center">
          <Bell className="mx-auto mb-3 h-7 w-7 text-[#94A3B8]" />
          <p className="text-sm text-[#64748B]">No notifications match this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <article
              key={n.id}
              className={`rounded-lg border p-4 space-y-2 ${
                n.isRead
                  ? 'border-[#DCE3EC] bg-white'
                  : 'border-[#18A6A6]/60 bg-[#F2FAFA]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0E7C7B]">
                    {TYPE_LABELS[n.type]}
                  </span>
                  <h2 className="text-sm font-semibold text-[#10253F]">{n.title}</h2>
                </div>
                <span className="text-xs tabular-nums text-[#64748B]">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#475569]">{n.body}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <div>
                  {n.linkPath && n.linkPath.startsWith('/') ? (
                    <Link
                      to={n.linkPath}
                      className="inline-flex items-center gap-1 font-semibold text-[#244C75] hover:underline"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </Link>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleRead(n)}
                    className="inline-flex items-center gap-1 text-[#475569] hover:text-[#10253F]"
                  >
                    <MailOpen className="h-3.5 w-3.5" />
                    <span>{n.isRead ? 'Mark unread' : 'Mark read'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete notification"
                    onClick={() => void handleDelete(n.id, !n.isRead)}
                    className="text-[#94A3B8] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
