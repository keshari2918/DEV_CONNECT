import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

function getEntityLink(type, id) {
  if (!type || !id) return null;
  if (type === 'PROJECT') return `/projects/${id}`;
  if (type === 'TASK') return `/tasks/${id}`;
  if (type === 'SUBMISSION') return `/submissions/${id}`;
  return null;
}

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/notifications', {
        params: { unreadOnly, size: 50 },
      });
      setItems(data.notifications.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark notification read'));
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.patch('/notifications/read-all');
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark all notifications read'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">{unreadCount} unread notifications</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            Unread only
          </label>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading notifications...</div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No notifications to display.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {items.map((n) => {
            const target = getEntityLink(n.relatedEntityType, n.relatedEntityId);
            return (
              <div
                key={n.id}
                className={`flex flex-wrap items-center justify-between gap-3 p-4 ${
                  n.read ? 'bg-white' : 'bg-brand-50/40'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {n.eventType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-900">{n.message}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {target && (
                    <Link
                      to={target}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
