import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopHeader from '../../components/TopHeader';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import api from '../../services/api';
import { 
  Calendar, Video, Clock, Search, Stethoscope, Sparkles, 
  Baby, HeartPulse, Bone, Pill, ArrowRight, CheckCircle2 
} from 'lucide-react';

const PatientDashboard = () => {
  const { user } = useAuth();
  const { t, getBilingual } = useLanguage();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientData();
  }, []);

  const fetchPatientData = async () => {
    try {
      const [aptRes, rxRes] = await Promise.all([
        api.get('/appointments/my-appointments'),
        api.get('/prescriptions/patient/my-prescriptions')
      ]);
      setAppointments(aptRes.data || []);
      setPrescriptions(rxRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const nextAppointment = appointments.find(a => a.status === 'confirmed' || a.status === 'in_progress');

  const specialities = [
    { title: "Cardiologist", local: "இருதயவியல்", count: "24 Doctors", icon: HeartPulse, color: "bg-teal-50 text-teal-700 border-teal-200" },
    { title: "Dermatologist", local: "தோல் மருத்துவர்", count: "18 Doctors", icon: Sparkles, color: "bg-sky-50 text-sky-700 border-sky-200" },
    { title: "Pediatrician", local: "குழந்தை மருத்துவர்", count: "15 Doctors", icon: Baby, color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    { title: "General Physician", local: "பொது மருத்துவர்", count: "32 Doctors", icon: Stethoscope, color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <TopHeader portalTitle="MediCare" subtitle="மெடிகேர்" roleLabel="Patient" />
      <div className="flex flex-1">
        <Sidebar activeRole="patient" />

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-7xl mx-auto overflow-y-auto">
          {/* Greeting Header */}
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {t('goodMorning')}, {user?.fullName || 'Priya'}! /
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {t('healthOverview')}
            </p>
          </div>

          {/* Banner: Upcoming Appointment with Quick Video Join Button */}
          {nextAppointment ? (
            <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
              <div className="flex items-center space-x-5 z-10">
                <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  {nextAppointment.doctor?.user?.full_name ? nextAppointment.doctor.user.full_name[4] : 'D'}
                </div>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-white/10 text-teal-200 text-[10px] font-bold uppercase tracking-wider">
                    <span>{getBilingual('upcomingAppointment')}</span>
                  </div>
                  <h3 className="text-lg font-bold">{nextAppointment.doctor?.user?.full_name}</h3>
                  <p className="text-xs text-teal-200 font-medium">
                    {nextAppointment.doctor?.speciality?.name} • {nextAppointment.appointment_date} at {nextAppointment.start_time}
                  </p>
                  <p className="text-[11px] text-teal-300 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{t('joinWarning')}</span>
                  </p>
                </div>
              </div>

              <div className="z-10 flex flex-col items-center sm:items-end w-full md:w-auto">
                <button
                  onClick={() => navigate(`/consultation/${nextAppointment.id}`)}
                  className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-teal-50 text-teal-900 font-black text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center space-x-2"
                >
                  <Video className="w-4 h-4 text-teal-700 stroke-[2.5]" />
                  <span>{getBilingual('joinVideoCall')}</span>
                </button>
              </div>

              <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-12 translate-y-12">
                <Stethoscope className="w-72 h-72 text-white" />
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold">Dr. Arun Raj • Cardiologist / இருதய மருத்துவர்</h3>
                <p className="text-xs text-teal-200">Scheduled: Today, 4:30 PM • Online Consultation (30 mins)</p>
                <p className="text-[11px] text-teal-300">{t('joinWarning')}</p>
              </div>
              <button
                onClick={() => navigate('/patient/find-doctors')}
                className="px-6 py-3 bg-white text-teal-900 font-bold text-xs rounded-2xl shadow-md hover:bg-teal-50 transition-all flex items-center space-x-2"
              >
                <Video className="w-4 h-4 text-teal-700" />
                <span>{getBilingual('joinVideoCall')}</span>
              </button>
            </div>
          )}

          {/* Vitals Summary Pill Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Blood Pressure / ரத்த அழுத்தம்</span>
              <p className="text-base font-black text-slate-800 mt-1">120/80 <span className="text-[10px] font-normal text-slate-500">mmHg</span></p>
              <span className="text-[10px] font-semibold text-emerald-600">Normal / இயல்பானது</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Blood Sugar / சர்க்கரை</span>
              <p className="text-base font-black text-slate-800 mt-1">98 <span className="text-[10px] font-normal text-slate-500">mg/dL</span></p>
              <span className="text-[10px] font-semibold text-emerald-600">Fasting Normal</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Heart Rate / இதயத் துடிப்பு</span>
              <p className="text-base font-black text-slate-800 mt-1">72 <span className="text-[10px] font-normal text-slate-500">bpm</span></p>
              <span className="text-[10px] font-semibold text-emerald-600">Steady Pulse</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Weight / எடை</span>
              <p className="text-base font-black text-slate-800 mt-1">64.5 <span className="text-[10px] font-normal text-slate-500">kg</span></p>
              <span className="text-[10px] font-semibold text-teal-600">BMI 22.1 Optimal</span>
            </div>
          </div>

          {/* Section: Find Doctor by Speciality */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                {getBilingual('findBySpeciality')}
              </h2>
              <button 
                onClick={() => navigate('/patient/find-doctors')}
                className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center space-x-1"
              >
                <span>{getBilingual('viewAll')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder={t('searchPlaceholder')}
                onFocus={() => navigate('/patient/find-doctors')}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
              />
            </div>

            {/* Speciality Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {specialities.map((spec, idx) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={idx}
                    onClick={() => navigate('/patient/find-doctors')}
                    className={`p-4 rounded-3xl border transition-all cursor-pointer hover:shadow-md hover:-translate-y-0.5 ${spec.color}`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shadow-xs mb-3">
                      <Icon className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">{spec.title}</h4>
                    <p className="text-[10px] font-semibold text-slate-500">{spec.local}</p>
                    <p className="text-[10px] text-teal-700 font-bold mt-2">{spec.count}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Grid: My Prescriptions & Payments / Records */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Prescriptions */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                  <Pill className="w-4 h-4 text-teal-600" />
                  <span>{getBilingual('myPrescriptions')}</span>
                </h3>
                <button
                  onClick={() => navigate('/patient/prescriptions')}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  {getBilingual('viewAll')} →
                </button>
              </div>

              <div className="space-y-3">
                {prescriptions.length > 0 ? (
                  prescriptions.slice(0, 3).map((rx) => (
                    <div key={rx.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{rx.diagnosis}</p>
                        <p className="text-[10px] text-slate-500">Dr. {rx.doctor?.user?.full_name} • {new Date(rx.created_at).toLocaleDateString()}</p>
                      </div>
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        {t('active')}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">Atorvastatin 10mg - 1/day after dinner</p>
                        <p className="text-[10px] text-slate-500">Prescribed by Dr. Arun Raj • 12 Nov 2024</p>
                      </div>
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        {t('active')} / செயலில்
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">Metformin 500mg - 1/day after meals</p>
                        <p className="text-[10px] text-slate-500">Prescribed by Dr. Lakshmi • 05 Nov 2024</p>
                      </div>
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        {t('active')} / செயலில்
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Payments & Records */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">
                  {getBilingual('payments')}
                </h3>
                <button
                  onClick={() => navigate('/patient/appointments')}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  {getBilingual('viewAll')} →
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-500 font-bold block">Consultation</span>
                  <span className="text-xs font-black text-slate-800">Dr. Arun</span>
                  <p className="text-[9px] text-slate-400 mt-1">12 Nov 2024</p>
                  <span className="text-[10px] font-bold text-teal-700 block mt-1 cursor-pointer hover:underline">View</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-500 font-bold block">₹1,200</span>
                  <span className="text-xs font-black text-slate-800">Vaccine</span>
                  <p className="text-[9px] text-slate-400 mt-1">20 Oct 2024</p>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold inline-block mt-1">Pending</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-500 font-bold block">Medical History</span>
                  <span className="text-xs font-black text-slate-800">Updated</span>
                  <p className="text-[9px] text-slate-400 mt-1">01 Nov 2024</p>
                  <span className="text-[10px] font-bold text-teal-700 block mt-1 cursor-pointer hover:underline">View</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <footer className="text-center text-[11px] text-slate-400 pt-6 border-t border-slate-200">
            © 2026 MediCare Telemedicine • Privacy / தனியுரிமை • Terms / விதிமுறைகள் • Help / உதவி
          </footer>
        </main>
      </div>
    </div>
  );
};

export default PatientDashboard;
