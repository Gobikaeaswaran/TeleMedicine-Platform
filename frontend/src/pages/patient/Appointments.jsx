import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle, Calendar, CheckCircle2, Clock, FileText, RefreshCw, Video, XCircle
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { pushDemoAppointmentNotification } from '../../components/NotificationsCenter';

const filters = [
  { id: 'all', label: 'All appointments' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

const Appointments = () => {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeFilter, setActiveFilter] = useState('upcoming');
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('12:00');
  const [reschedulingId, setReschedulingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        if (token?.startsWith('demo_')) {
          const demoAppointments = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
          if (active) setAppointments(demoAppointments);
          return;
        }

        const res = await api.get('/appointments/my-appointments');
        if (active) setAppointments(res.data);
      } catch (loadError) {
        if (active) setError('We could not load your appointments. Please try again.');
        console.error('Failed to load patient appointments', loadError);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAppointments();
    return () => {
      active = false;
    };
  }, [token]);

  const counts = useMemo(() => ({
    all: appointments.length,
    upcoming: appointments.filter((appointment) => ['confirmed', 'in_progress', 'pending_payment'].includes(appointment.status)).length,
    completed: appointments.filter((appointment) => appointment.status === 'completed').length,
    cancelled: appointments.filter((appointment) => appointment.status === 'cancelled').length,
  }), [appointments]);

  const visibleAppointments = useMemo(() => {
    if (activeFilter === 'upcoming') {
      return appointments.filter((appointment) => ['confirmed', 'in_progress', 'pending_payment'].includes(appointment.status));
    }
    if (activeFilter === 'completed' || activeFilter === 'cancelled') {
      return appointments.filter((appointment) => appointment.status === activeFilter);
    }
    return appointments;
  }, [activeFilter, appointments]);

  const getStatusBadge = (status) => {
    const badges = {
      confirmed: 'bg-emerald-100 text-emerald-800',
      in_progress: 'bg-amber-100 text-amber-800',
      completed: 'bg-slate-100 text-slate-700',
      pending_payment: 'bg-orange-100 text-orange-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    const labels = {
      confirmed: 'Confirmed',
      in_progress: 'In progress',
      completed: 'Completed',
      pending_payment: 'Payment pending',
      cancelled: 'Cancelled',
    };
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${badges[status] || 'bg-slate-100 text-slate-600'}`}>
        {status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
        {status === 'cancelled' && <XCircle className="h-3.5 w-3.5" />}
        {labels[status] || status}
      </span>
    );
  };

  const cancelAppointment = async () => {
    if (!appointmentToCancel) return;
    const appointment = appointmentToCancel;
    setCancellingId(appointment.id);
    setCancelError('');
    setNotice('');
    try {
      if (token?.startsWith('demo_')) {
        const savedAppointments = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
        if (!Array.isArray(savedAppointments)) {
          throw new Error('Stored demo appointments are invalid.');
        }
        const updatedAppointments = savedAppointments.map((item) => (
          item.id === appointment.id ? { ...item, status: 'cancelled' } : item
        ));
        localStorage.setItem('telemed_demo_appointments', JSON.stringify(updatedAppointments));
      } else {
        await api.patch(`/appointments/${appointment.id}/cancel`);
      }

      setAppointments((current) => current.map((item) => (
        item.id === appointment.id ? { ...item, status: 'cancelled' } : item
      )));
      if (token?.startsWith('demo_')) {
        pushDemoAppointmentNotification('patient', {
          id: `notif-pat-cancel-${Date.now()}`,
          appointment_id: appointment.id,
          notification_type: 'appointment.cancelled',
          reminder_stage: 'cancelled',
          channel: 'in_app',
          title: 'Appointment Cancelled',
          body: `Your appointment on ${appointment.appointment_date} at ${appointment.start_time} was cancelled and reminders stopped.`,
          action_url: '/patient/appointments',
          status: 'sent',
          created_at: new Date().toISOString(),
          channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
        });
      }
      setNotice('Your appointment was cancelled.');
      setAppointmentToCancel(null);
    } catch (cancelError) {
      setCancelError('We could not cancel this appointment. It may have already started or changed. Refresh and try again.');
      console.error('Failed to cancel patient appointment', cancelError);
    } finally {
      setCancellingId(null);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!appointmentToReschedule) return;
    const apt = appointmentToReschedule;
    setReschedulingId(apt.id);
    setError('');
    setNotice('');
    const [hh, mm] = rescheduleStart.split(':').map(Number);
    const endDate = new Date(2000, 0, 1, hh, mm + 30);
    const rescheduleEnd = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
    try {
      if (token?.startsWith('demo_')) {
        const savedAppointments = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
        const updatedAppointments = savedAppointments.map((item) => (
          item.id === apt.id
            ? { ...item, appointment_date: rescheduleDate, start_time: rescheduleStart, end_time: rescheduleEnd, status: 'confirmed' }
            : item
        ));
        localStorage.setItem('telemed_demo_appointments', JSON.stringify(updatedAppointments));
        pushDemoAppointmentNotification('patient', {
          id: `notif-pat-resch-${Date.now()}`,
          appointment_id: apt.id,
          notification_type: 'appointment.rescheduled',
          reminder_stage: 'rescheduled',
          channel: 'in_app',
          title: 'Appointment Rescheduled',
          body: `Your appointment was rescheduled to ${rescheduleDate} at ${rescheduleStart}.`,
          action_url: '/patient/appointments',
          status: 'sent',
          created_at: new Date().toISOString(),
          channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
        });
      } else {
        await api.patch(`/appointments/${apt.id}/reschedule`, {
          appointment_date: rescheduleDate,
          start_time: rescheduleStart,
          end_time: rescheduleEnd,
        });
      }
      setAppointments((current) => current.map((item) => (
        item.id === apt.id
          ? { ...item, appointment_date: rescheduleDate, start_time: rescheduleStart, end_time: rescheduleEnd, status: 'confirmed' }
          : item
      )));
      setNotice('Your appointment was rescheduled and new reminders have been scheduled.');
      setAppointmentToReschedule(null);
    } catch (reschError) {
      setError('Could not reschedule this appointment. The slot may be unavailable.');
      console.error('Failed to reschedule appointment', reschError);
    } finally {
      setReschedulingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Your care schedule</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Appointments</h1>
          <p className="mt-1 text-sm text-slate-500">Review upcoming visits and keep track of your consultation history.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/patient/find-doctors')}
          className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800"
        >
          Book a consultation
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" /> {notice}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex gap-1 overflow-x-auto" aria-label="Filter appointments">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setActiveFilter(filter.id)}
              aria-pressed={activeFilter === filter.id}
              className={`flex flex-shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                activeFilter === filter.id
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              {filter.label}
              <span className={`rounded-full px-2 py-0.5 text-[11px] ${activeFilter === filter.id ? 'bg-white text-teal-800' : 'bg-slate-100 text-slate-500'}`}>
                {counts[filter.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-400">Loading your appointments...</div>
      ) : visibleAppointments.length === 0 ? (
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-10 text-center sm:p-12">
          <Calendar className="mx-auto h-12 w-12 text-slate-300" />
          <h2 className="text-base font-bold text-slate-800">
            {activeFilter === 'upcoming' ? 'No upcoming appointments' : `No ${activeFilter === 'all' ? '' : `${activeFilter} `}appointments`}
          </h2>
          <p className="mx-auto max-w-md text-sm text-slate-500">
            {activeFilter === 'upcoming'
              ? 'Find a verified doctor and choose a time that works for you.'
              : 'Your appointment history will appear here.'}
          </p>
          {activeFilter === 'upcoming' && (
            <button
              type="button"
              onClick={() => navigate('/patient/find-doctors')}
              className="mt-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              Find a doctor
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleAppointments.map((appointment) => {
            const canCancel = ['confirmed', 'pending_payment'].includes(appointment.status);
            return (
              <article
                key={appointment.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-base font-bold text-slate-900">
                        {appointment.doctor?.user?.full_name || 'Your doctor'}
                      </h2>
                      {getStatusBadge(appointment.status)}
                    </div>
                    <p className="text-sm font-semibold text-teal-700">
                      {appointment.doctor?.speciality?.name || 'Online consultation'}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" /> {appointment.appointment_date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-slate-400" /> {appointment.start_time} - {appointment.end_time}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['confirmed', 'in_progress'].includes(appointment.status) && (
                      <button
                        type="button"
                        onClick={() => navigate(`/consultation/${appointment.id}`)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        <Video className="h-4 w-4" /> Join video visit
                      </button>
                    )}
                    {appointment.status === 'pending_payment' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/patient/checkout/${appointment.id}`)}
                        className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-600"
                      >
                        Complete payment
                      </button>
                    )}
                    {appointment.status === 'completed' && (
                      <button
                        type="button"
                        onClick={() => navigate('/patient/prescriptions')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                      >
                        <FileText className="h-4 w-4" /> View prescriptions
                      </button>
                    )}
                    {canCancel && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAppointmentToReschedule(appointment);
                            setRescheduleDate(appointment.appointment_date || '');
                            setRescheduleStart(appointment.start_time || '12:00');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setNotice('');
                            setCancelError('');
                            setAppointmentToCancel(appointment);
                          }}
                          className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {appointmentToReschedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={handleRescheduleSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">Reschedule Appointment</h2>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">New Date</label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">New Start Time</label>
              <input
                type="time"
                required
                value={rescheduleStart}
                onChange={(e) => setRescheduleStart(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAppointmentToReschedule(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={Boolean(reschedulingId)}
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
              >
                {reschedulingId ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {appointmentToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !cancellingId) setAppointmentToCancel(null);
        }}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-appointment-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <XCircle className="h-6 w-6" />
            </div>
            <h2 id="cancel-appointment-title" className="mt-4 text-lg font-extrabold text-slate-900">Cancel this appointment?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Your appointment with <strong>{appointmentToCancel.doctor?.user?.full_name || 'your doctor'}</strong> on{' '}
              <strong>{appointmentToCancel.appointment_date}</strong> at <strong>{appointmentToCancel.start_time}</strong> will be cancelled.
            </p>
            <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900">
              Cancelling does not automatically process a refund. Contact support if you have already made a payment.
            </p>
            {cancelError && (
              <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-5 text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {cancelError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={() => setAppointmentToCancel(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Keep appointment
              </button>
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={cancelAppointment}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                {cancellingId ? 'Cancelling...' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
