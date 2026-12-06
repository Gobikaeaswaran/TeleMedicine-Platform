import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, Clock, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

import { getDemoNotificationsKey } from './NotificationsCenter';

const DEFAULT_DEMO_NOTIFICATIONS = [
  {
    id: 'demo-n1',
    notification_type: 'ai.assistant_ready',
    title: 'AI Health Assistant active',
    body: 'Describe symptoms or ask to check open doctor slots anytime from the bottom-right chat.',
    action_url: null,
    status: 'sent',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-n2',
    notification_type: 'appointment.reminder',
    title: 'Automated visit reminders enabled',
    body: 'Booking confirmations plus 24h & 1h reminders are delivered via Email, SMS, and Dashboard.',
    action_url: '/patient/appointments',
    status: 'sent',
    created_at: new Date().toISOString(),
  },
];

const NotificationBell = ({ onActionNavigate, onViewAll, role = 'patient', variant = 'light' }) => {
  const { token } = useAuth();
  const langCtx = useLanguage();
  const t = langCtx?.t || ((k) => k);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const containerRef = useRef(null);
  const isDemo = !token || token.startsWith('demo_');

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      if (isDemo) {
        try {
          const demoKey = getDemoNotificationsKey(role);
          const saved = JSON.parse(localStorage.getItem(demoKey) || localStorage.getItem('telemed_demo_notifications') || 'null');
          if (active) {
            setItems(Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_DEMO_NOTIFICATIONS);
          }
        } catch {
          if (active) setItems(DEFAULT_DEMO_NOTIFICATIONS);
        }
        return;
      }

      try {
        const { data } = await api.get('/notifications/');
        if (active && Array.isArray(data)) setItems(data);
      } catch {
        if (active) setItems([]);
      }
    };

    loadNotifications();
    const onUpdated = () => loadNotifications();
    window.addEventListener('telemed_notifications_updated', onUpdated);

    let ws;
    if (!isDemo && token) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/v1/notifications/ws?token=${encodeURIComponent(token)}`;
      try {
        ws = new WebSocket(wsUrl);
        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.event === 'notification.created' && payload.notification) {
              setItems((prev) => [payload.notification, ...prev]);
            }
          } catch {
            // Ignore malformed messages
          }
        };
      } catch {
        // WebSocket optional when running without backend proxy
      }
    }

    return () => {
      active = false;
      window.removeEventListener('telemed_notifications_updated', onUpdated);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [isDemo, role, token]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const unreadCount = useMemo(
    () => items.filter((item) => item.status !== 'read').length,
    [items]
  );

  const persistDemo = (nextItems) => {
    try {
      localStorage.setItem(getDemoNotificationsKey(role), JSON.stringify(nextItems));
      window.dispatchEvent(new Event('telemed_notifications_updated'));
    } catch {
      // Ignore storage errors
    }
  };

  const handleMarkRead = async (notif) => {
    const updated = items.map((item) =>
      item.id === notif.id ? { ...item, status: 'read' } : item
    );
    setItems(updated);

    if (isDemo) {
      persistDemo(updated);
    } else {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch {
        // Keep optimistic UI state
      }
    }

    setOpen(false);
    if (notif.action_url) {
      if (onActionNavigate) {
        onActionNavigate(notif.action_url);
      } else {
        navigate(notif.action_url);
      }
    }
  };

  const handleMarkAllRead = async () => {
    const updated = items.map((item) => ({ ...item, status: 'read' }));
    setItems(updated);
    if (isDemo) {
      persistDemo(updated);
    } else {
      try {
        await api.post('/notifications/read-all');
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch {
        // Ignore
      }
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('notifications')}
        title={t('notifications')}
        className={`p-2 rounded-xl transition-colors relative ${
          variant === 'dark'
            ? 'text-white/85 hover:text-white hover:bg-teal-700/60'
            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
        }`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-teal-700" />
              <span className="text-xs font-bold text-slate-900">{t('notifications')}</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                  {t('notificationsNew', { count: unreadCount })}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-teal-700 hover:text-teal-900 flex items-center space-x-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('markAllRead')}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {t('noNotifications')}
              </div>
            ) : (
              items.map((notif) => {
                const isUnread = notif.status !== 'read';
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleMarkRead(notif)}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start space-x-3 ${
                      isUnread ? 'bg-teal-50/40' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
                        isUnread ? 'bg-teal-600' : 'bg-slate-200'
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{notif.body}</p>
                      <p className="text-[10px] text-slate-400 flex items-center space-x-1 pt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(notif.created_at).toLocaleString()}</span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
          {onViewAll && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onViewAll();
              }}
              className="w-full py-2.5 bg-slate-50 hover:bg-teal-50 text-teal-800 text-[11px] font-bold border-t border-slate-100 transition-colors"
            >
              {t('viewAllNotifications') === 'viewAllNotifications' ? 'View all notifications →' : t('viewAllNotifications')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
