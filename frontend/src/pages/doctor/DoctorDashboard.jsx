import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopHeader from '../../components/TopHeader';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { 
  Calendar, Video, Clock, CheckCircle2, IndianRupee, Plus, 
  Sparkles, FileText, Send, User, ChevronRight, AlertCircle, Edit 
} from 'lucide-react';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick Prescription State
  const [rxPatient, setRxPatient] = useState('Sarah Johnson');
  const [rxDrug, setRxDrug] = useState('Lisinopril 10mg');
  const [rxDosage, setRxDosage] = useState('1 tablet daily');
  const [rxNotes, setRxNotes] = useState('Take in the morning with water');
  const [rxSent, setRxSent] = useState(false);

  useEffect(() => {
    fetchDoctorQueue();
  }, []);

  const fetchDoctorQueue = async () => {
    try {
      const res = await api.get('/appointments/my-appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendQuickRx = (e) => {
    e.preventDefault();
    setRxSent(true);
    setTimeout(() => setRxSent(false), 3000);
  };

  const todaySlots = [
    { time: "02:00 PM", status: "Available", color: "text-emerald-700 bg-emerald-50" },
    { time: "02:30 PM", status: "Available", color: "text-emerald-700 bg-emerald-50" },
    { time: "03:00 PM", status: "Booked", color: "text-amber-700 bg-amber-50" },
    { time: "03:30 PM", status: "Available", color: "text-emerald-700 bg-emerald-50" },
    { time: "04:00 PM", status: "Available", color: "text-emerald-700 bg-emerald-50" },
    { time: "04:30 PM", status: "Break", color: "text-slate-500 bg-slate-100" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <TopHeader portalTitle="MediCare+" subtitle="Doctor Portal" roleLabel="Cardiologist • Online" />
      <div className="flex flex-1">
        <Sidebar activeRole="doctor" />

        {/* Main Doctor Dashboard Area */}
        <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-7xl mx-auto overflow-y-auto">
          {/* Welcome Header */}
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Doctor Dashboard</h1>
            <p className="text-xs text-slate-500 font-medium">
              Welcome back, {user?.fullName || 'Dr. Emily Carter'} — here's your consultation queue for today
            </p>
          </div>

          {/* 4 Stat Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400">Today's Appointments</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-slate-900">6</span>
                <span className="text-[11px] font-bold text-teal-600">+2 from yesterday</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400">Completed</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-emerald-600">3</span>
                <span className="text-[11px] font-bold text-slate-500">50% completed</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400">Pending</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-amber-500">2</span>
                <span className="text-[11px] font-bold text-amber-600">Upcoming soon</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400">Today's Revenue</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-teal-800">₹225</span>
                <span className="text-[11px] font-bold text-emerald-600">+₹75 vs avg</span>
              </div>
            </div>
          </div>

          {/* Main 2-Column Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Columns: Appointments & AI Summary */}
            <div className="lg:col-span-8 space-y-6">
              {/* Today's Appointments List */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-slate-900 text-sm">Today's Appointments</h3>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold">
                      6 Appointments
                    </span>
                  </div>
                  <button 
                    onClick={() => navigate('/doctor/schedule')}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Schedule New</span>
                  </button>
                </div>

                {/* Queue Cards */}
                <div className="space-y-3">
                  {/* Item 1 */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white font-bold flex items-center justify-center text-xs">
                        SJ
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-slate-900">Sarah Johnson</span>
                          <span className="text-[10px] text-slate-500">32 • Female</span>
                        </div>
                        <p className="text-[11px] text-teal-700 font-semibold">Follow-up • Video Call</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-800">09:30 AM • 30 mins</span>
                        <span className="block text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-full w-max ml-auto">
                          Confirmed
                        </span>
                      </div>
                      <button
                        onClick={() => navigate('/consultation/demo-1')}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Join Video Call</span>
                      </button>
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white font-bold flex items-center justify-center text-xs">
                        MC
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-slate-900">Michael Chen</span>
                          <span className="text-[10px] text-slate-500">45 • Male</span>
                        </div>
                        <p className="text-[11px] text-sky-700 font-semibold">Consultation • New Patient</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-800">10:15 AM • 45 mins</span>
                        <span className="block text-[10px] font-bold text-amber-700 bg-amber-100/60 px-2 py-0.5 rounded-full w-max ml-auto">
                          Pending
                        </span>
                      </div>
                      <button
                        onClick={() => navigate('/consultation/demo-2')}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Join Video Call</span>
                      </button>
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                        PG
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-slate-900">Priya Gupta</span>
                          <span className="text-[10px] text-slate-500">28 • Female</span>
                        </div>
                        <p className="text-[11px] text-indigo-700 font-semibold">Review • Lab Results</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-800">11:00 AM • 20 mins</span>
                        <span className="block text-[10px] font-bold text-teal-700 bg-teal-100/60 px-2 py-0.5 rounded-full w-max ml-auto">
                          Checked-in
                        </span>
                      </div>
                      <button
                        onClick={() => navigate('/consultation/demo-3')}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Join Video Call</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Patient AI Summary Panel (Matching Mockup 2) */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Patient AI Summary</h3>
                    <span className="text-[10px] bg-slate-100 text-slate-500 font-semibold px-2 py-0.5 rounded-md">
                      AI Generated • Powered by Clinical LLM
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 p-3 bg-teal-50/60 rounded-2xl border border-teal-100">
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-bold flex items-center justify-center text-xs">
                    SJ
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Sarah Johnson — Summary</h4>
                    <p className="text-[10px] text-slate-500">Last visit: 20 Aug 2024 • Hypertension follow-up</p>
                  </div>
                </div>

                {/* AI Summary bullet points */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs text-slate-700">
                  <p className="font-bold text-teal-800 flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Clinical AI Synthesis</span>
                  </p>
                  <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed">
                    <li>Patient reports consistent blood pressure, averaging 122/78 over past week.</li>
                    <li>Complains of mild fatigue, improved sleep since medication adjustment.</li>
                    <li>No chest pain or shortness of breath reported (Emergency Screen: Negative).</li>
                    <li>Adhering to prescribed Lisinopril 10mg daily.</li>
                    <li>Next check recommended: Lipid panel review.</li>
                  </ul>
                  <div className="pt-2 flex items-center space-x-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Risk Level: Low
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                      Recommended: Continue current treatment
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-3 pt-2">
                  <button className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200">
                    View Full Medical Record
                  </button>
                  <button 
                    onClick={() => navigate('/consultation/demo-1')}
                    className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Write Prescription</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right 4 Columns: Availability Slots, Consultation Fees & Quick Rx */}
            <div className="lg:col-span-4 space-y-6">
              {/* Availability Slots */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                    <Clock className="w-4 h-4 text-teal-600" />
                    <span>Availability Slots</span>
                  </h3>
                  <button className="text-[10px] font-bold text-teal-700 hover:underline">+ Add Slot</button>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Today • 6 Sept</span>
                  <div className="space-y-1.5">
                    {todaySlots.map((slot, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <span className="font-semibold text-slate-700">{slot.time}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${slot.color}`}>
                          {slot.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <button className="text-[11px] font-bold text-teal-700 hover:underline block text-center w-full">
                  Manage Weekly Availability →
                </button>
              </div>

              {/* Consultation Fees Card */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                    <IndianRupee className="w-4 h-4 text-teal-600" />
                    <span>Consultation Fees</span>
                  </h3>
                  <Edit className="w-3.5 h-3.5 text-slate-400 cursor-pointer hover:text-teal-600" />
                </div>

                <div className="p-3 bg-teal-50 rounded-2xl border border-teal-100 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-teal-800 uppercase block">Video Consultation</span>
                    <span className="text-lg font-black text-teal-900">₹45.00</span>
                    <span className="text-[10px] text-teal-700 block">per 30 min session</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 block">Follow-up</span>
                    <span className="text-xs font-bold text-slate-700">₹25.00</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-1 text-xs">
                  <span className="text-[11px] font-medium text-slate-600">Accepting New Patients</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 text-teal-600 rounded" />
                </div>
              </div>

              {/* Quick Prescription Widget */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                  <FileText className="w-4 h-4 text-teal-600" />
                  <h3 className="font-bold text-slate-900 text-xs">Write Prescription</h3>
                </div>

                {rxSent && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[10px] font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Prescription sent to patient record!</span>
                  </div>
                )}

                <form onSubmit={handleSendQuickRx} className="space-y-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">Patient</label>
                    <select
                      value={rxPatient}
                      onChange={(e) => setRxPatient(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      <option value="Sarah Johnson">Sarah Johnson</option>
                      <option value="Michael Chen">Michael Chen</option>
                      <option value="Priya Gupta">Priya Gupta</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">Medication</label>
                    <input
                      type="text"
                      value={rxDrug}
                      onChange={(e) => setRxDrug(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      placeholder="e.g. Lisinopril 10mg"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">Dosage & Frequency</label>
                    <input
                      type="text"
                      value={rxDosage}
                      onChange={(e) => setRxDosage(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      placeholder="e.g. 1 tablet daily"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">Notes</label>
                    <textarea
                      rows="2"
                      value={rxNotes}
                      onChange={(e) => setRxNotes(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      placeholder="Add instructions for patient..."
                    ></textarea>
                  </div>

                  <div className="flex space-x-2 pt-1">
                    <button
                      type="button"
                      className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                    >
                      Save Draft
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send to Patient</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DoctorDashboard;
