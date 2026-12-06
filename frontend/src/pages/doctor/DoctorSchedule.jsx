import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Calendar, Clock, Video, User, CheckCircle2 } from 'lucide-react';

const DoctorSchedule = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/appointments/my-appointments');
      setAppointments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Doctor Consultation Queue</h1>
        <p className="text-sm text-slate-500">Scheduled patient consultations and intake records</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading your schedule...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No scheduled patients right now</h3>
          <p className="text-xs text-slate-400">Your upcoming booked consultations will appear here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((apt) => (
            <div key={apt.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <h3 className="font-bold text-slate-900 text-base">{apt.patient?.user?.full_name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    apt.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {apt.status}
                  </span>
                </div>

                <div className="flex items-center space-x-4 text-xs text-slate-500">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{apt.appointment_date}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{apt.start_time} - {apt.end_time}</span>
                  </span>
                </div>

                {apt.ai_intake_summary && (
                  <div className="mt-2 bg-sky-50 border border-sky-100 p-2.5 rounded-xl text-xs text-slate-700 max-w-xl">
                    <span className="font-bold text-sky-800">Pre-visit symptom brief: </span>
                    <span className="line-clamp-2">{apt.ai_intake_summary}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3 w-full md:w-auto">
                <button
                  onClick={() => navigate(`/consultation/${apt.id}`)}
                  className="w-full md:w-auto px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center space-x-2"
                >
                  <Video className="w-4 h-4" />
                  <span>Start Consultation</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DoctorSchedule;
