import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  Check,
  CheckCheck,
  Clock,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import api from '../services/api';

const DEFAULT_DEMO_NOTIFICATIONS = {
  patient: [
    {
      id: 'demo-pat-n1',
      appointment_id: null,
      notification_type: 'appointment.reminder_info',
      reminder_stage: 'booking_confirmation',
      channel: 'in_app',
      title: 'Automated Appointment Reminders Active',
      body: 'Booking confirmations and 24-hour / 1-hour reminders are sent automatically to your registered email and mobile number.',
      action_url: '/patient/appointments',
      status: 'sent',
      created_at: new Date().toISOString(),
      channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
    },
  ],
  doctor: [
    {
      id: 'demo-doc-n1',
      appointment_id: null,
      notification_type: 'appointment.reminder_info',
      reminder_stage: 'booking_confirmation',
      channel: 'in_app',
      title: 'Automated Patient Schedule Alerts Active',
      body: 'New patient bookings, 24h & 1h reminders, reschedules, and cancellations arrive here and via your registered email and SMS.',
      action_url: '/doctor/dashboard',
      status: 'sent',
      created_at: new Date().toISOString(),
      channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
    },
  ],
};

const EN_FALLBACK = {
  notifications: 'Notifications',
  notificationsCenterTitle: 'Notifications & Automated Reminders',
  notificationsCenterSubtitle: 'Booking confirmations, 24h & 1h upcoming reminders, reschedules, and cancellations',
  notifFilterAll: 'All',
  notifFilterUnread: 'Unread',
  notifFilterConfirmations: 'Confirmations',
  notifFilterReminders: 'Reminders',
  notifFilterChanges: 'Changes & Cancellations',
  notifMarkRead: 'Mark Read',
  markAllRead: 'Mark all read',
  notifReadBadge: 'Read',
  notifUnreadBadge: 'Unread',
  notifPreferencesTitle: 'Notification Channels',
  notifPrefInApp: 'Dashboard Alerts',
  notifPrefEmail: 'Email Reminders',
  notifPrefSms: 'SMS Reminders',
  notifStageConfirmation: 'Booking Confirmation',
  notifStage24h: '24h Reminder',
  notifStage1h: '1h Final Reminder',
  notifStageRescheduled: 'Rescheduled',
  notifStageCancelled: 'Cancelled',
  notifChannelEmail: 'Email',
  notifChannelSms: 'SMS',
  notifChannelInApp: 'Dashboard',
  notifStatusSent: 'Sent',
  notifStatusFailed: 'Failed',
  notifStatusPending: 'Pending',
  noNotifications: "You're all caught up—no notifications right now.",
  noNotificationsFilter: 'No notifications match this filter.',
};

export const getDemoNotificationsKey = (role = 'patient') =>
  `telemed_demo_notifications_${role === 'doctor' ? 'doctor' : 'patient'}`;

export const pushDemoAppointmentNotification = (role, entry) => {
  const key = getDemoNotificationsKey(role);
  try {
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const list = Array.isArray(existing) ? existing : [];
    const next = [entry, ...list].slice(0, 60);
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event('telemed_notifications_updated'));
  } catch {
    // Ignore storage errors
  }
};

const STAGE_BADGE_STYLES = {
  booking_confirmation: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  '24h_before': 'bg-sky-50 text-sky-800 border-sky-200',
  '1h_before': 'bg-amber-50 text-amber-800 border-amber-200',
  rescheduled: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  cancelled: 'bg-red-50 text-red-800 border-red-200',
};

const STATUS_PILL = {
  sent: 'bg-emerald-100 text-emerald-800',
  read: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-800',
};

const inferStage = (item) => {
  if (item.reminder_stage) return item.reminder_stage;
  const type = item.notification_type || '';
  if (type === 'appointment.confirmed' || type === 'appointment.booked') return 'booking_confirmation';
  if (type === 'apt_reminder_24h') return '24h_before';
  if (type === 'apt_reminder_1h') return '1h_before';
  if (type === 'appointment.rescheduled') return 'rescheduled';
  if (type === 'appointment.cancelled') return 'cancelled';
  return 'booking_confirmation';
};

const NotificationsCenter = ({ role = 'patient', token, t: translate, onActionNavigate }) => {
  const t = translate || ((key) => EN_FALLBACK[key] || key);
  const isDemo = !token || token.startsWith('demo_');

  const [rawRecords, setRawRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [prefs, setPrefs] = useState({ in_app_enabled: true, email_enabled: true, sms_enabled: true });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    if (isDemo) {
      try {
        const stored = JSON.parse(localStorage.getItem(getDemoNotificationsKey(role)) || 'null');
        const fallback = DEFAULT_DEMO_NOTIFICATIONS[role === 'doctor' ? 'doctor' : 'patient'];
        setRawRecords(Array.isArray(stored) && stored.length > 0 ? stored : fallback);
        const storedPrefs = JSON.parse(localStorage.getItem(`telemed_notif_prefs_${role}`) || 'null');
        if (storedPrefs) setPrefs(storedPrefs);
      } catch {
        setRawRecords(DEFAULT_DEMO_NOTIFICATIONS[role === 'doctor' ? 'doctor' : 'patient']);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const [notifRes, prefRes] = await Promise.all([
        api.get('/notifications/', { params: { channel: 'all', limit: 100 } }),
        api.get('/notifications/preferences').catch(() => ({ data: null })),
      ]);
      if (Array.isArray(notifRes.data)) {
        setRawRecords(notifRes.data);
      }
      if (prefRes?.data) {
        setPrefs({
          in_app_enabled: Boolean(prefRes.data.in_app_enabled),
          email_enabled: Boolean(prefRes.data.email_enabled),
          sms_enabled: Boolean(prefRes.data.sms_enabled),
        });
      }
    } catch {
      setRawRecords([]);
    } finally {
      setLoading(false);
    }
  }, [isDemo, role]);

  useEffect(() => {
    loadData();
    const onUpdated = () => loadData();
    window.addEventListener('telemed_notifications_updated', onUpdated);
    return () => window.removeEventListener('telemed_notifications_updated', onUpdated);
  }, [loadData]);

  // Group Email / SMS delivery status rows alongside their primary In-App notification card
  const groupedItems = useMemo(() => {
    if (isDemo) {
      return rawRecords.map((item) => ({
        ...item,
        stage: inferStage(item),
        channelStatuses: item.channels || { in_app: item.status === 'read' ? 'sent' : item.status },
      }));
    }

    const inApp = [];
    const deliveryMap = new Map();
    const standaloneExternal = [];

    for (const row of rawRecords) {
      const stage = inferStage(row);
      const key = `${row.appointment_id || row.notification_type}:${stage}:${row.metadata_json?.reschedule_version ?? ''}`;
      if (row.channel === 'in_app') {
        inApp.push({ row, key, stage });
      } else {
        if (!deliveryMap.has(key)) deliveryMap.set(key, {});
        deliveryMap.get(key)[row.channel] = row.status;
        standaloneExternal.push({ row, key, stage });
      }
    }

    if (inApp.length > 0) {
      return inApp.map(({ row, key, stage }) => ({
        ...row,
        stage,
        channelStatuses: {
          in_app: row.status === 'read' ? 'sent' : row.status,
          ...(deliveryMap.get(key) || {}),
        },
      }));
    }

    return standaloneExternal.map(({ row, stage }) => ({
      ...row,
      stage,
      channelStatuses: { [row.channel]: row.status },
    }));
  }, [isDemo, rawRecords]);

  const unreadCount = useMemo(
    () => groupedItems.filter((item) => item.status !== 'read').length,
    [groupedItems]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'unread') return groupedItems.filter((item) => item.status !== 'read');
    if (filter === 'confirmations') {
      return groupedItems.filter((item) => item.stage === 'booking_confirmation');
    }
    if (filter === 'reminders') {
      return groupedItems.filter((item) => ['24h_before', '1h_before', '5m_before'].includes(item.stage));
    }
    if (filter === 'changes') {
      return groupedItems.filter((item) => ['rescheduled', 'cancelled', 'slot_expired'].includes(item.stage));
    }
    return groupedItems;
  }, [filter, groupedItems]);

  const handleMarkRead = async (notif) => {
    if (notif.status === 'read') return;
    if (isDemo) {
      const next = rawRecords.map((r) => (r.id === notif.id ? { ...r, status: 'read' } : r));
      setRawRecords(next);
      try {
        localStorage.setItem(getDemoNotificationsKey(role), JSON.stringify(next));
      } catch {
        // Ignore
      }
      window.dispatchEvent(new Event('telemed_notifications_updated'));
      return;
    }

    setRawRecords((prev) => prev.map((r) => (r.id === notif.id ? { ...r, status: 'read' } : r)));
    try {
      await api.patch(`/notifications/${notif.id}/read`);
      window.dispatchEvent(new Event('telemed_notifications_updated'));
    } catch {
      loadData();
    }
  };

  const handleMarkAllRead = async () => {
    if (isDemo) {
      const next = rawRecords.map((r) => ({ ...r, status: 'read' }));
      setRawRecords(next);
      try {
        localStorage.setItem(getDemoNotificationsKey(role), JSON.stringify(next));
      } catch {
        // Ignore
      }
      window.dispatchEvent(new Event('telemed_notifications_updated'));
      return;
    }

    setRawRecords((prev) => prev.map((r) => ({ ...r, status: 'read' })));
    try {
      await api.post('/notifications/read-all');
      window.dispatchEvent(new Event('telemed_notifications_updated'));
    } catch {
      loadData();
    }
  };

  const handleTogglePref = async (field) => {
    const nextPrefs = { ...prefs, [field]: !prefs[field] };
    setPrefs(nextPrefs);
    if (isDemo) {
      try {
        localStorage.setItem(`telemed_notif_prefs_${role}`, JSON.stringify(nextPrefs));
      } catch {
        // Ignore
      }
      return;
    }

    setSavingPrefs(true);
    try {
      await api.put('/notifications/preferences', { [field]: nextPrefs[field] });
    } catch {
      setPrefs(prefs);
    } finally {
      setSavingPrefs(false);
    }
  };

  const stageLabel = (stage) => {
    if (stage === 'booking_confirmation') return t('notifStageConfirmation');
    if (stage === '24h_before') return t('notifStage24h');
    if (stage === '1h_before') return t('notifStage1h');
    if (stage === 'rescheduled') return t('notifStageRescheduled');
    if (stage === 'cancelled') return t('notifStageCancelled');
    return t('notifications');
  };

  const stageIcon = (stage) => {
    if (stage === 'booking_confirmation') return <CalendarCheck2 className="w-4 h-4 text-emerald-700" />;
    if (stage === 'cancelled') return <XCircle className="w-4 h-4 text-red-600" />;
    if (stage === 'rescheduled') return <RefreshCw className="w-4 h-4 text-indigo-600" />;
    return <Clock className="w-4 h-4 text-teal-700" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Bell className="w-6 h-6 text-[#008170]" />
            <span>{t('notificationsCenterTitle')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t('notificationsCenterSubtitle')}</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-xl bg-[#008170] hover:bg-[#006e5e] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{t('markAllRead')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Notification Channel Preferences Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-teal-700" />
          <span className="text-xs font-bold text-slate-800">{t('notifPreferencesTitle')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {[
            { key: 'in_app_enabled', label: t('notifPrefInApp'), Icon: Bell },
            { key: 'email_enabled', label: t('notifPrefEmail'), Icon: Mail },
            { key: 'sms_enabled', label: t('notifPrefSms'), Icon: MessageSquare },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              disabled={savingPrefs}
              onClick={() => handleTogglePref(key)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-2 transition-all ${
                prefs[key]
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              <span
                className={`w-2 h-2 rounded-full ${prefs[key] ? 'bg-emerald-500' : 'bg-slate-300'}`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 shadow-xs">
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: 'all', label: t('notifFilterAll') },
            { id: 'unread', label: `${t('notifFilterUnread')} (${unreadCount})` },
            { id: 'confirmations', label: t('notifFilterConfirmations') },
            { id: 'reminders', label: t('notifFilterReminders') },
            { id: 'changes', label: t('notifFilterChanges') },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
          Loading notifications...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-2 shadow-xs">
          <Bell className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            {filter === 'all' ? t('noNotifications') : t('noNotificationsFilter')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((notif) => {
            const isUnread = notif.status !== 'read';
            const channelStatuses = notif.channelStatuses || {};
            return (
              <div
                key={notif.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xs ${
                  isUnread
                    ? 'bg-white border-teal-300 ring-1 ring-teal-100'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      {stageIcon(notif.stage)}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm ${isUnread ? 'font-extrabold text-slate-900' : 'font-bold text-slate-800'}`}>
                          {notif.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                            STAGE_BADGE_STYLES[notif.stage] || 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {stageLabel(notif.stage)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isUnread ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isUnread ? t('notifUnreadBadge') : t('notifReadBadge')}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{notif.body}</p>

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                        <span className="text-slate-400 flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(notif.created_at).toLocaleString()}</span>
                        </span>
                        {Object.entries(channelStatuses).map(([chan, st]) => (
                          <span
                            key={chan}
                            className={`px-2 py-0.5 rounded-full font-bold inline-flex items-center space-x-1 ${
                              STATUS_PILL[st] || 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {chan === 'email' && <Mail className="w-2.5 h-2.5" />}
                            {chan === 'sms' && <MessageSquare className="w-2.5 h-2.5" />}
                            {chan === 'in_app' && <Bell className="w-2.5 h-2.5" />}
                            <span>
                              {chan === 'email'
                                ? t('notifChannelEmail')
                                : chan === 'sms'
                                  ? t('notifChannelSms')
                                  : t('notifChannelInApp')}
                              :{' '}
                              {st === 'failed'
                                ? t('notifStatusFailed')
                                : st === 'pending'
                                  ? t('notifStatusPending')
                                  : t('notifStatusSent')}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-end sm:self-start flex-shrink-0">
                    {isUnread && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notif)}
                        className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold flex items-center space-x-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('notifMarkRead')}</span>
                      </button>
                    )}
                    {notif.action_url && onActionNavigate && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isUnread) handleMarkRead(notif);
                          onActionNavigate(notif.action_url);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold"
                      >
                        {t('viewAll') === 'viewAll' ? 'View' : t('viewAll')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NotificationsCenter;

