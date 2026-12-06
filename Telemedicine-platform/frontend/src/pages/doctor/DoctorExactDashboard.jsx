import React, { useState } from 'react';
import { 
  Calendar, Video, Clock, CheckCircle2, DollarSign, Plus, 
  FileText, Send, User, ChevronRight, AlertCircle, Edit,
  Search, Bell, LayoutDashboard, Users, MessageSquare, CreditCard, 
  Settings, HelpCircle, Activity, Save, Check, Shield, Lock, 
  BellRing, X, Phone, Mic, MicOff, VideoOff, Download, RefreshCw, Trash2
} from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   AVAILABILITY TAB — fully self-contained with add/remove
───────────────────────────────────────────────────────────── */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const AvailabilityTab = ({ onBack }) => {
  const [availSlots, setAvailSlots] = useState([
    { id: 1, day: 'Monday',    start: '09:00', end: '09:30', duration: '30', type: 'Video' },
    { id: 2, day: 'Monday',    start: '10:00', end: '10:30', duration: '30', type: 'Video' },
    { id: 3, day: 'Wednesday', start: '11:00', end: '11:30', duration: '30', type: 'Video' },
    { id: 4, day: 'Friday',    start: '14:00', end: '14:30', duration: '30', type: 'Video' },
    { id: 5, day: 'Friday',    start: '15:00', end: '15:30', duration: '30', type: 'Video' },
  ]);

  const [form, setForm] = useState({ day: 'Monday', start: '', end: '', duration: '30', type: 'Video' });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    setError('');
    if (!form.start || !form.end) { setError('Please select both start and end time.'); return; }
    if (form.start >= form.end) { setError('Start time must be before end time.'); return; }
    // Conflict check on same day
    const conflict = availSlots.find(s => s.day === form.day && !(form.end <= s.start || form.start >= s.end));
    if (conflict) { setError(`Conflicts with existing slot ${conflict.start}–${conflict.end} on ${conflict.day}.`); return; }
    const newSlot = { ...form, id: Date.now() };
    setAvailSlots(prev => [...prev, newSlot].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start.localeCompare(b.start)));
    setForm(f => ({ ...f, start: '', end: '' }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleRemove = (id) => setAvailSlots(prev => prev.filter(s => s.id !== id));

  const slotsByDay = DAYS.reduce((acc, day) => {
    acc[day] = availSlots.filter(s => s.day === day);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Clock className="w-5 h-5 text-[#008198]" />
            <span>Manage Availability</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Add or remove your available consultation time slots by day</p>
        </div>
        <button onClick={onBack} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">
          ← Back to Dashboard
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── ADD SLOT FORM ── */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
            <Plus className="w-4 h-4 text-teal-600" />
            <span>Add New Slot</span>
          </h3>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[11px] font-semibold flex items-start space-x-1.5">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {saved && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-[11px] font-semibold flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Slot added successfully!</span>
            </div>
          )}

          <form onSubmit={handleAdd} className="space-y-3">
            {/* Day */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Day</label>
              <select
                value={form.day}
                onChange={e => setForm(f => ({ ...f, day: e.target.value }))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
              >
                {DAYS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>

            {/* Start & End */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Start Time</label>
                <input
                  type="time"
                  value={form.start}
                  onChange={e => setForm(f => ({ ...f, start: e.target.value }))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">End Time</label>
                <input
                  type="time"
                  value={form.end}
                  onChange={e => setForm(f => ({ ...f, end: e.target.value }))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                  required
                />
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Session Duration</label>
              <select
                value={form.duration}
                onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
              >
                <option value="15">15 Minutes</option>
                <option value="30">30 Minutes</option>
                <option value="45">45 Minutes</option>
                <option value="60">60 Minutes</option>
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Consultation Type</label>
              <div className="flex space-x-2">
                {['Video', 'Audio', 'Chat'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, type: t }))}
                    className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      form.type === t
                        ? 'bg-[#008198] text-white border-[#008198]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 shadow-sm transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Slot</span>
            </button>
          </form>
        </div>

        {/* ── CURRENT SLOTS BY DAY ── */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Your Availability — {availSlots.length} slot{availSlots.length !== 1 ? 's' : ''} set
            </h3>
            <span className="text-[10px] text-slate-400">Click × to remove a slot</span>
          </div>

          {DAYS.map(day => (
            <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className={`px-4 py-2.5 flex items-center justify-between ${
                slotsByDay[day].length > 0 ? 'bg-teal-50 border-b border-teal-100' : 'bg-slate-50 border-b border-slate-100'
              }`}>
                <span className={`text-xs font-bold ${slotsByDay[day].length > 0 ? 'text-teal-800' : 'text-slate-400'}`}>
                  {day}
                </span>
                {slotsByDay[day].length > 0 ? (
                  <span className="text-[10px] text-teal-700 font-bold bg-teal-100 px-2 py-0.5 rounded-full">
                    {slotsByDay[day].length} slot{slotsByDay[day].length > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">No slots — day off</span>
                )}
              </div>

              {slotsByDay[day].length > 0 ? (
                <div className="p-3 flex flex-wrap gap-2">
                  {slotsByDay[day].map(slot => (
                    <div
                      key={slot.id}
                      className="flex items-center space-x-2 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2 group"
                    >
                      <div>
                        <span className="text-xs font-bold text-teal-900 block">
                          {slot.start} – {slot.end}
                        </span>
                        <span className="text-[10px] text-teal-600">
                          {slot.duration} min • {slot.type}
                        </span>
                      </div>
                      <button
                        onClick={() => handleRemove(slot.id)}
                        className="ml-1 w-5 h-5 rounded-full bg-red-100 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition-all"
                        title="Remove slot"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-3 text-[11px] text-slate-400 italic">
                  No availability set for {day}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
/* ─────────────────────────────────────────────────────────────── */

const DoctorExactDashboard = ({ onLogout }) => {
  const [activeNav, setActiveNav] = useState('Dashboard');
  
  // Interactive State
  const [rxPatient, setRxPatient] = useState('Sarah Johnson');
  const [rxDrug, setRxDrug] = useState('Lisinopril 10mg');
  const [rxDosage, setRxDosage] = useState('1 tablet daily');
  const [rxNotes, setRxNotes] = useState('');
  const [rxSent, setRxSent] = useState(false);
  const [activeVideoCall, setActiveVideoCall] = useState(null); // When patient video call is joined
  const [activePatientChat, setActivePatientChat] = useState('Sarah Johnson');
  const [chatMessage, setChatMessage] = useState('');

  // Settings State
  const [consultationFee, setConsultationFee] = useState(45.00);
  const [followUpFee, setFollowUpFee] = useState(25.00);
  const [slotDuration, setSlotDuration] = useState('30');
  const [autoAcceptBookings, setAutoAcceptBookings] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [savedSettings, setSavedSettings] = useState(false);

  // Appointments List
  const [appointmentsList, setAppointmentsList] = useState([
    { id: 'apt-01', initials: 'SJ', color: 'bg-teal-600', name: 'Sarah Johnson', info: '32 • Female', tag: 'Follow-up • Video Call', time: '09:30 AM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' },
    { id: 'apt-02', initials: 'MC', color: 'bg-blue-600', name: 'Michael Chen', info: '45 • Male', tag: 'Consultation • New Patient', time: '10:15 AM • 45 mins', status: 'Pending', statusClass: 'text-amber-700 bg-amber-50 border border-amber-200' },
    { id: 'apt-03', initials: 'PG', color: 'bg-purple-600', name: 'Priya Gupta', info: '28 • Female', tag: 'Review • Lab Results', time: '11:00 AM • 20 mins', status: 'Checked-in', statusClass: 'text-slate-700 bg-slate-100 border border-slate-200' },
    { id: 'apt-04', initials: 'RK', color: 'bg-emerald-600', name: 'Robert Kim', info: '52 • Male', tag: 'Hypertension Follow-up', time: '02:00 PM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' },
    { id: 'apt-05', initials: 'AL', color: 'bg-indigo-600', name: 'Anita Lopez', info: '39 • Female', tag: 'ECG Review & Advice', time: '03:30 PM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' }
  ]);

  // Patients Roster
  const [patientsList, setPatientsList] = useState([
    { id: 'PAT-1021', name: 'Sarah Johnson', age: 32, gender: 'Female', phone: '+1 (555) 234-5678', lastVisit: 'Today', condition: 'Hypertension Stage 1', bloodPressure: '122/78 mmHg', status: 'Active' },
    { id: 'PAT-1045', name: 'Michael Chen', age: 45, gender: 'Male', phone: '+1 (555) 876-5432', lastVisit: '10 Nov 2024', condition: 'Type 2 Diabetes', bloodPressure: '130/85 mmHg', status: 'Pending Review' },
    { id: 'PAT-1088', name: 'Priya Gupta', age: 28, gender: 'Female', phone: '+91 98765 12345', lastVisit: '04 Nov 2024', condition: 'Arrhythmia Evaluation', bloodPressure: '118/75 mmHg', status: 'Active' },
    { id: 'PAT-1092', name: 'Robert Kim', age: 52, gender: 'Male', phone: '+1 (555) 432-1098', lastVisit: '28 Oct 2024', condition: 'Post-CABG Follow-up', bloodPressure: '125/80 mmHg', status: 'Active' },
    { id: 'PAT-1104', name: 'Anita Lopez', age: 39, gender: 'Female', phone: '+1 (555) 654-3210', lastVisit: '15 Oct 2024', condition: 'Hyperlipidemia', bloodPressure: '120/80 mmHg', status: 'Active' }
  ]);

  // Prescriptions History
  const [prescriptionsHistory, setPrescriptionsHistory] = useState([
    { id: 'RX-8841', patient: 'Sarah Johnson', drug: 'Lisinopril 10mg', dosage: '1 tablet daily morning', date: '06 Sept 2024', status: 'Active', refills: 3 },
    { id: 'RX-8839', patient: 'Michael Chen', drug: 'Metformin 500mg', dosage: '1 tablet twice daily with meals', date: '04 Sept 2024', status: 'Active', refills: 5 },
    { id: 'RX-8820', patient: 'Robert Kim', drug: 'Atorvastatin 20mg', dosage: '1 tablet at bedtime', date: '28 Aug 2024', status: 'Active', refills: 2 },
    { id: 'RX-8812', patient: 'Anita Lopez', drug: 'Amlodipine 5mg', dosage: '1 tablet daily', date: '15 Aug 2024', status: 'Completed', refills: 0 }
  ]);

  // Messages Mock Data
  const [chatMessages, setChatMessages] = useState({
    'Sarah Johnson': [
      { sender: 'patient', text: 'Hello Dr. Carter, I checked my BP this morning and it was 122/78.', time: '09:15 AM' },
      { sender: 'doctor', text: 'Good morning Sarah! That is an excellent reading. Are you having any dizziness from the Lisinopril?', time: '09:20 AM' },
      { sender: 'patient', text: 'No dizziness at all. Feeling much more energetic.', time: '09:22 AM' }
    ],
    'Michael Chen': [
      { sender: 'patient', text: 'Dr. Carter, here is my fasting sugar reading: 112 mg/dL.', time: 'Yesterday' },
      { sender: 'doctor', text: 'Good improvement Michael. Please continue current dosage of Metformin.', time: 'Yesterday' }
    ],
    'Priya Gupta': [
      { sender: 'patient', text: 'Uploaded my 24-hr Holter monitor report for review.', time: '08:30 AM' },
      { sender: 'doctor', text: 'Thank you Priya. Reviewing the rhythm strip now.', time: '08:45 AM' }
    ]
  });

  const slots = [
    { time: '02:00 PM', status: 'Available', color: 'text-teal-700 bg-teal-50' },
    { time: '02:30 PM', status: 'Available', color: 'text-teal-700 bg-teal-50' },
    { time: '03:00 PM', status: 'Booked', color: 'text-amber-700 bg-amber-50' },
    { time: '03:30 PM', status: 'Available', color: 'text-teal-700 bg-teal-50' },
    { time: '04:00 PM', status: 'Available', color: 'text-teal-700 bg-teal-50' },
    { time: '04:30 PM', status: 'Break', color: 'text-slate-500 bg-slate-100' },
  ];

  const handleSendRx = (e) => {
    e.preventDefault();
    const newRx = {
      id: `RX-${Math.floor(Math.random() * 9000 + 1000)}`,
      patient: rxPatient,
      drug: rxDrug,
      dosage: rxDosage,
      date: 'Today',
      status: 'Active',
      refills: 2
    };
    setPrescriptionsHistory([newRx, ...prescriptionsHistory]);
    setRxSent(true);
    setTimeout(() => setRxSent(false), 3000);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    const currentChat = chatMessages[activePatientChat] || [];
    setChatMessages({
      ...chatMessages,
      [activePatientChat]: [
        ...currentChat,
        { sender: 'doctor', text: chatMessage, time: 'Just now' }
      ]
    });
    setChatMessage('');
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 3000);
  };

  // Doctor Profile State
  const [doctorProfile, setDoctorProfile] = useState({
    name: 'Dr. Rajesh Sharma',
    qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi) • Reg: DMC-24819',
    speciality: 'General Medicine',
    fee: 400,
    experience: 14,
    languages: 'English, Hindi, Punjabi',
    bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.',
    email: 'dr.sharma@telemedicare.com',
    phone: '+91 98101 23456',
    verified: true
  });
  const [doctorProfileSaved, setDoctorProfileSaved] = useState(false);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Appointments', icon: Calendar },
    { name: 'Patients', icon: Users },
    { name: 'Messages', icon: MessageSquare, badge: 5 },
    { name: 'Availability', icon: Clock },
    { name: 'Billing', icon: DollarSign },
    { name: 'Doctor Profile', icon: User },
    { name: 'Settings', icon: Settings },
  ];

  return (
    <div className="bg-[#eef2f6] text-slate-800 font-sans p-3 sm:p-5 antialiased min-h-screen">
      <div className="max-w-[1360px] mx-auto bg-white rounded-[24px] shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">
        
        {/* Top Navbar */}
        <header className="px-6 py-3.5 bg-[#005f73] text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-teal-400/20 border border-teal-300/40 flex items-center justify-center text-teal-200 shadow-xs">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">MediCare+</span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-teal-800/80 text-teal-200 border border-teal-600/50">
              Doctor Portal
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input 
                type="text" 
                placeholder="Search patients, records..."
                className="pl-8 pr-4 py-1.5 bg-white text-slate-800 rounded-lg text-xs w-64 focus:outline-none placeholder-slate-400"
              />
            </div>

            <div className="relative">
              <Bell className="w-4 h-4 text-white/80 hover:text-white cursor-pointer" />
              <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                3
              </span>
            </div>

            <div 
              onClick={() => setActiveNav('Doctor Profile')}
              className="flex items-center space-x-2 pl-2 border-l border-teal-700 cursor-pointer hover:opacity-90 transition-opacity"
              title="View & Edit Doctor Profile"
            >
              <div className="w-8 h-8 rounded-full bg-teal-200 border border-white/40 flex items-center justify-center text-xs font-bold text-teal-900 shadow-xs">
                {doctorProfile.name.split(' ').map(n=>n[0]).join('').substring(0, 2) || 'DS'}
              </div>
              <div className="text-left text-xs leading-tight">
                <span className="font-bold text-white block">{doctorProfile.name}</span>
                <span className="text-[10px] text-teal-200 flex items-center">
                  {doctorProfile.speciality} • Online <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ml-1"></span>
                </span>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onLogout();
                }}
                className="ml-3 text-[10px] font-bold text-teal-300 hover:text-white bg-teal-800/60 hover:bg-teal-700/80 px-2 py-1 rounded transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Body Layout */}
        <div className="flex flex-1 min-h-[780px]">
          {/* Left Menu Sidebar */}
          <aside className="w-56 bg-white border-r border-slate-100 flex flex-col justify-between p-4 flex-shrink-0">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 px-3">Menu</p>
              <nav className="space-y-1">
                {navItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.name;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveNav(item.name)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-[#008198] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Icon className="w-4 h-4" />
                        <span>{item.name}</span>
                      </div>
                      {item.badge && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                          isActive ? 'bg-white text-[#008198]' : 'bg-[#008198] text-white'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

          </aside>

          {/* Right Main Content Area */}
          <main className="flex-1 bg-[#f4f7fa] p-6 lg:p-7 space-y-5 overflow-y-auto">
            
            {/* 1. DASHBOARD VIEW (Mockup 2 Exact Match) */}
            {activeNav === 'Dashboard' && (
              <>
                {/* Greeting & Subtitle */}
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Doctor Dashboard</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Welcome back, Dr. Carter — here's your schedule for today, Friday, 6 Sept 2024</p>
                </div>

                {/* KPI Cards Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                        <Calendar className="w-3.5 h-3.5 text-teal-600" />
                        <span>Today's Appointments</span>
                      </div>
                      <span className="text-2xl font-black text-slate-900 block mt-0.5">6</span>
                      <span className="text-[10px] text-emerald-600 font-bold">^ +2 from yesterday</span>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Completed</span>
                      </div>
                      <span className="text-2xl font-black text-slate-900 block mt-0.5">3</span>
                      <span className="text-[10px] text-slate-500 font-semibold">50% completed</span>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>Pending <span className="bg-amber-100 text-amber-800 px-1 rounded-full text-[9px] font-bold">2</span></span>
                      </div>
                      <span className="text-2xl font-black text-slate-900 block mt-0.5">2</span>
                      <span className="text-[10px] text-slate-500 font-semibold">Upcoming soon</span>
                    </div>
                  </div>


                </div>

                {/* Main 2-Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Left Column (Appointments & AI Summary) */}
                  <div className="lg:col-span-2 space-y-5">
                    {/* Today's Appointments Table */}
                    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-xs font-bold text-slate-900">Today's Appointments</h3>
                          <span className="px-2 py-0.5 bg-teal-50 text-teal-800 text-[10px] font-bold rounded-full">
                            6 Appointments
                          </span>
                        </div>
                        <button 
                          onClick={() => setActiveNav('Appointments')}
                          className="px-3 py-1 bg-[#008198] hover:bg-[#006e82] text-white rounded-lg text-[10px] font-bold flex items-center space-x-1 shadow-2xs"
                        >
                          <Video className="w-3 h-3" />
                          <span>Schedule New</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {appointmentsList.slice(0, 3).map((apt, idx) => (
                          <div key={idx} className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-colors">
                            <div className="flex items-center space-x-3">
                              <div className={`w-8 h-8 rounded-full ${apt.color} text-white flex items-center justify-center font-bold text-xs`}>
                                {apt.initials}
                              </div>
                              <div>
                                <span className="font-bold text-xs text-slate-900 block leading-tight">{apt.name}</span>
                                <span className="text-[10px] text-slate-400 block">{apt.info}</span>
                                <span className="text-[10px] text-teal-700 font-semibold block">{apt.tag}</span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-3">
                              <div className="text-right">
                                <span className="text-xs font-bold text-slate-800 block">{apt.time}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full inline-block mt-0.5 ${apt.statusClass}`}>
                                  {apt.status}
                                </span>
                              </div>
                              <button 
                                onClick={() => setActiveVideoCall(apt)}
                                className="px-3 py-1.5 bg-[#008198] hover:bg-[#006e82] text-white rounded-lg text-xs font-bold flex items-center space-x-1 shadow-2xs transition-all active:scale-95"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Join Video Call</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Right Column (Availability, Fees & Prescription) */}
                  <div className="space-y-5">
                    {/* Availability Slots */}
                    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          <span>Availability Slots</span>
                        </div>
                        <button 
                          onClick={() => setActiveNav('Availability')}
                          className="text-[10px] font-bold text-teal-600 hover:underline"
                        >
                          + Add Slot
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold block">TODAY • 6 SEPT</span>

                      <div className="grid grid-cols-2 gap-2">
                        {slots.map((s, i) => (
                          <div key={i} className="flex items-center justify-between p-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs">
                            <span className="font-semibold text-slate-700 text-[11px]">{s.time}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${s.color}`}>
                              {s.status}
                            </span>
                          </div>
                        ))}
                      </div>

                      <button 
                        onClick={() => setActiveNav('Availability')}
                        className="text-[10px] font-bold text-teal-600 hover:underline block pt-1"
                      >
                        Manage Weekly Availability →
                      </button>
                    </div>

                    {/* Consultation Fees */}
                    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                          <DollarSign className="w-3.5 h-3.5 text-teal-600" />
                          <span>Consultation Fees</span>
                        </div>
                        <button onClick={() => setActiveNav('Settings')}>
                          <Edit className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                        </button>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-500 font-semibold block">Video Consultation</span>
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline space-x-1">
                            <span className="text-xl font-black text-slate-900">₹{consultationFee.toFixed(2)}</span>
                            <span className="text-[10px] text-slate-400 font-medium">per 30 min session</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-900">₹{followUpFee.toFixed(2)}</span>
                            <span className="text-[9px] text-slate-400 block">Follow-up</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <span className="font-bold text-slate-700 text-[11px]">Accepting New Patients</span>
                        <input 
                          type="checkbox" 
                          checked={autoAcceptBookings}
                          onChange={(e) => setAutoAcceptBookings(e.target.checked)}
                          className="h-4 w-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 block">Fees updated on 1 Sept 2024</span>
                    </div>

                    {/* Write Prescription Box */}
                    <div id="write-rx-section" className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 space-y-3">
                      <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                        <FileText className="w-3.5 h-3.5 text-teal-600" />
                        <span>Write Prescription</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block -mt-2">Create new prescription</span>

                      {rxSent && (
                        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[10px] font-bold flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Prescription sent to patient successfully!</span>
                        </div>
                      )}

                      <form onSubmit={handleSendRx} className="space-y-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Patient</label>
                          <select 
                            value={rxPatient}
                            onChange={(e) => setRxPatient(e.target.value)}
                            className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                          >
                            {patientsList.map(p => (
                              <option key={p.id} value={p.name}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Medication</label>
                          <input 
                            type="text" 
                            required
                            value={rxDrug}
                            onChange={(e) => setRxDrug(e.target.value)}
                            placeholder="e.g. Lisinopril 10mg"
                            className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Dosage & Frequency</label>
                          <input 
                            type="text" 
                            required
                            value={rxDosage}
                            onChange={(e) => setRxDosage(e.target.value)}
                            placeholder="e.g. 1 tablet daily"
                            className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Clinical Notes</label>
                          <input 
                            type="text" 
                            value={rxNotes}
                            onChange={(e) => setRxNotes(e.target.value)}
                            placeholder="Add instructions for the patient..."
                            className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button 
                            type="button"
                            onClick={() => alert('Draft saved locally.')}
                            className="py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-[10px] font-bold rounded-lg transition-all"
                          >
                            Save as Draft
                          </button>
                          <button 
                            type="submit"
                            className="py-1.5 bg-[#008198] hover:bg-[#006e82] text-white text-[10px] font-bold rounded-lg flex items-center justify-center space-x-1 shadow-2xs transition-all"
                          >
                            <Send className="w-3 h-3" />
                            <span>Send to Patient</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 2. APPOINTMENTS TAB */}
            {activeNav === 'Appointments' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                      <Calendar className="w-5 h-5 text-[#008198]" />
                      <span>Doctor Appointments Schedule</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Review, manage, and launch online patient video consultations</p>
                  </div>
                  <button 
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex space-x-2">
                      <span className="px-3 py-1 bg-[#008198] text-white rounded-lg text-xs font-bold cursor-pointer">All (5)</span>
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 cursor-pointer">Confirmed (3)</span>
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 cursor-pointer">Pending (1)</span>
                    </div>
                    <span className="text-xs text-slate-400 font-semibold">Today: Friday, 6 Sept 2024</span>
                  </div>

                  <div className="space-y-3">
                    {appointmentsList.map((apt) => (
                      <div key={apt.id} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div className="flex items-center space-x-3.5">
                          <div className={`w-10 h-10 rounded-full ${apt.color} text-white flex items-center justify-center font-bold text-sm shadow-xs`}>
                            {apt.initials}
                          </div>
                          <div>
                            <span className="font-bold text-sm text-slate-900 block">{apt.name}</span>
                            <span className="text-xs text-slate-400 block">{apt.info} • ID: {apt.id}</span>
                            <span className="text-xs text-teal-700 font-semibold block">{apt.tag}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <span className="text-sm font-bold text-slate-800 block">{apt.time}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${apt.statusClass}`}>
                              {apt.status}
                            </span>
                          </div>
                          <button 
                            onClick={() => setActiveVideoCall(apt)}
                            className="px-4 py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all active:scale-95"
                          >
                            <Video className="w-4 h-4" />
                            <span>Launch Consultation Call</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. PATIENTS TAB */}
            {activeNav === 'Patients' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                      <Users className="w-5 h-5 text-[#008198]" />
                      <span>My Patients Directory</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Clinical records, contact details, and vital trends for assigned patients</p>
                  </div>
                  <button 
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {patientsList.map((p) => (
                      <div key={p.id} className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl space-y-3 hover:shadow-xs transition-all">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-[#008198] text-white flex items-center justify-center font-bold text-sm">
                              {p.name.split(' ').map(n=>n[0]).join('')}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">{p.name}</h4>
                              <p className="text-[11px] text-slate-400">{p.age} yrs • {p.gender} • ID: {p.id}</p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                            {p.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs bg-white p-2.5 rounded-xl border border-slate-100">
                          <div>
                            <span className="text-[10px] text-slate-400 block font-medium">Condition</span>
                            <span className="font-bold text-slate-800 text-[11px]">{p.condition}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-medium">Recent BP</span>
                            <span className="font-bold text-teal-700 text-[11px]">{p.bloodPressure}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400">Last visit: {p.lastVisit}</span>
                          <div className="flex space-x-1.5">
                            <button 
                              onClick={() => {
                                setActivePatientChat(p.name);
                                setActiveNav('Messages');
                              }}
                              className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[10px] font-bold"
                            >
                              Message
                            </button>
                            <button 
                              onClick={() => {
                                setRxPatient(p.name);
                                setActiveNav('Dashboard');
                              }}
                              className="px-2.5 py-1 bg-[#008198] hover:bg-[#006e82] text-white rounded-lg text-[10px] font-bold"
                            >
                              Prescribe
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. MESSAGES TAB */}
            {activeNav === 'Messages' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                      <MessageSquare className="w-5 h-5 text-[#008198]" />
                      <span>Patient Consultation Messages</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Direct encrypted messaging with consulting patients</p>
                  </div>
                  <button 
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs grid grid-cols-1 md:grid-cols-3 overflow-hidden min-h-[500px]">
                  {/* Left Patient Chat List */}
                  <div className="border-r border-slate-100 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 block mb-2">Patients</span>
                    {Object.keys(chatMessages).map((patientName, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActivePatientChat(patientName)}
                        className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between ${
                          activePatientChat === patientName
                            ? 'bg-teal-50 border border-teal-200 text-teal-900'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#008198] text-white flex items-center justify-center font-bold text-xs">
                            {patientName.split(' ').map(n=>n[0]).join('')}
                          </div>
                          <div>
                            <span className="font-bold text-xs block">{patientName}</span>
                            <span className="text-[10px] text-slate-400 block truncate max-w-[120px]">
                              {chatMessages[patientName][chatMessages[patientName].length - 1]?.text}
                            </span>
                          </div>
                        </div>
                        <span className="text-[9px] text-slate-400">
                          {chatMessages[patientName][chatMessages[patientName].length - 1]?.time}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Right Chat Window */}
                  <div className="md:col-span-2 flex flex-col justify-between bg-[#fbfcfd]">
                    <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-white">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#008198] text-white flex items-center justify-center font-bold text-xs">
                          {activePatientChat.split(' ').map(n=>n[0]).join('')}
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900 block">{activePatientChat}</span>
                          <span className="text-[10px] text-emerald-600 font-semibold">Online • Verified Consultation</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => setActiveNav('Dashboard')}
                        className="px-2.5 py-1 bg-teal-50 text-teal-800 hover:bg-teal-100 rounded-lg text-xs font-bold"
                      >
                        View Health Record
                      </button>
                    </div>

                    {/* Messages Body */}
                    <div className="p-4 space-y-3 overflow-y-auto max-h-[350px]">
                      {(chatMessages[activePatientChat] || []).map((msg, i) => (
                        <div key={i} className={`flex ${msg.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] rounded-2xl p-3 text-xs shadow-2xs ${
                            msg.sender === 'doctor'
                              ? 'bg-[#008198] text-white rounded-tr-none'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                          }`}>
                            <p>{msg.text}</p>
                            <span className={`text-[9px] mt-1 block text-right ${
                              msg.sender === 'doctor' ? 'text-teal-200' : 'text-slate-400'
                            }`}>
                              {msg.time}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Message Input Form */}
                    <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100 flex items-center space-x-2">
                      <input 
                        type="text" 
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        placeholder={`Reply to ${activePatientChat}...`}
                        className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                      <button 
                        type="submit"
                        className="px-4 py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* 5. AVAILABILITY TAB */}
            {activeNav === 'Availability' && (
              <AvailabilityTab onBack={() => setActiveNav('Dashboard')} />
            )}

            {/* 8. BILLING TAB */}
            {activeNav === 'Billing' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                      <DollarSign className="w-5 h-5 text-[#008198]" />
                      <span>Doctor Billing & Payout Earnings</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage consultation fee schedule and direct bank deposit records</p>
                  </div>
                  <button 
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase">Consultation Fees</h3>
                    <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <span className="font-bold text-xs text-slate-800 block">30-Min Video Consultation</span>
                        <span className="text-[10px] text-slate-400">Standard general patient consultation</span>
                      </div>
                      <span className="text-lg font-black text-teal-800">₹{consultationFee.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <span className="font-bold text-xs text-slate-800 block">15-Min Follow-up Session</span>
                        <span className="text-[10px] text-slate-400">Returning patient medication review</span>
                      </div>
                      <span className="text-lg font-black text-teal-800">₹{followUpFee.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase">Direct Deposit Payout Account</h3>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
                      <span className="font-bold block">Bank of America (Checking •••• 9821)</span>
                      <p className="text-[11px] text-emerald-700">Next scheduled weekly payout: ₹2,840 on Monday, 9 Sept 2024</p>
                    </div>
                    <button 
                      onClick={() => alert('Payout statements downloaded!')}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
                    >
                      Download Monthly Tax Invoices
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 9. SETTINGS TAB */}
            {activeNav === 'Settings' && (
              <div className="space-y-6 max-w-4xl">
                <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Settings className="w-6 h-6 text-teal-600" />
                      <span>Doctor Practice & Consultation Settings</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manage your consultation fees, schedule preferences, and notification channels
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                {savedSettings && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Doctor practice settings updated successfully!</span>
                  </div>
                )}

                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <DollarSign className="w-4 h-4 text-teal-600" />
                      <span>Fee Schedule & Appointment Duration</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Video Session Fee (₹)</label>
                        <input
                          type="number"
                          value={consultationFee}
                          onChange={(e) => setConsultationFee(Number(e.target.value))}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Follow-up Fee ($)</label>
                        <input
                          type="number"
                          value={followUpFee}
                          onChange={(e) => setFollowUpFee(Number(e.target.value))}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Slot Duration</label>
                        <select
                          value={slotDuration}
                          onChange={(e) => setSlotDuration(e.target.value)}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                        >
                          <option value="15">15 minutes</option>
                          <option value="20">20 minutes</option>
                          <option value="30">30 minutes</option>
                          <option value="45">45 minutes</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-teal-600" />
                      <span>Digital Medical License & Signature</span>
                    </h3>
                    <div className="p-3 bg-teal-50/60 rounded-xl border border-teal-200 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-teal-900 block">State Medical Board License: CA-98231</span>
                        <span className="text-[10px] text-teal-700">Cardiology Specialist Certification • Verified Active</span>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                        Verified Doctor
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveNav('Dashboard')}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
                <section aria-labelledby="doctor-support-heading" className="space-y-4">
                  <div className="border-b border-slate-200 pb-3">
                    <h3 id="doctor-support-heading" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
                      <HelpCircle className="h-5 w-5 text-[#008198]" />
                      Help & Support
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">Clinical guidance and technical support contacts</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
                      <h4 className="text-xs font-bold text-teal-900">Clinical Emergency Guidance</h4>
                      <p className="mt-1 text-[11px] text-teal-800">For urgent patient symptoms, direct the patient to local emergency services or the nearest emergency department. This platform is not an emergency service.</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <h4 className="text-xs font-bold text-slate-900">Technical Support</h4>
                      <p className="mt-1 text-[11px] text-slate-600">For login, camera, microphone, or appointment issues, contact the support team.</p>
                      <a href="mailto:support@telemedicare.com" className="mt-2 block text-xs font-bold text-teal-800 hover:underline">support@telemedicare.com</a>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 10. DOCTOR PROFILE TAB (Matches Screenshot 6) */}
            {activeNav === 'Doctor Profile' && (
              <div className="space-y-6 max-w-3xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <User className="w-5 h-5 text-[#008198]" />
                      <span>Doctor Professional Profile</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Update your medical credentials, clinical bio, and consultation fee structure
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                {doctorProfileSaved && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Doctor profile changes saved and updated successfully!</span>
                  </div>
                )}

                {/* Profile Card Header matching Screenshot 6 */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#008198] text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-teal-400/40 flex-shrink-0">
                    {doctorProfile.name.split(' ').map(n=>n[0]).join('').substring(0, 2) || 'D'}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-900">{doctorProfile.name}</h3>
                    <p className="text-xs text-slate-500">{doctorProfile.qualifications}</p>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e6f7f5] text-[#008170] border border-[#a3e3d9]">
                      VERIFIED
                    </span>
                  </div>
                </div>

                {/* Profile Edit Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setDoctorProfileSaved(true);
                    setTimeout(() => setDoctorProfileSaved(false), 3000);
                  }}
                  className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Medical Speciality
                      </label>
                      <select
                        value={doctorProfile.speciality}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, speciality: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      >
                        <option value="General Medicine">General Medicine</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Dermatology">Dermatology</option>
                        <option value="Pediatrics">Pediatrics</option>
                        <option value="Neurology">Neurology</option>
                        <option value="Orthopedics">Orthopedics</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Consultation Fee (INR ₹)
                      </label>
                      <input
                        type="number"
                        required
                        value={doctorProfile.fee}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, fee: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        value={doctorProfile.experience}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, experience: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Languages Spoken
                      </label>
                      <input
                        type="text"
                        value={doctorProfile.languages}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, languages: e.target.value })}
                        placeholder="e.g. English, Hindi, Punjabi..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Doctor Bio & Practice Summary
                    </label>
                    <textarea
                      rows={3}
                      value={doctorProfile.bio}
                      onChange={(e) => setDoctorProfile({ ...doctorProfile, bio: e.target.value })}
                      placeholder="Brief description of your clinical expertise and practice background..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setActiveNav('Dashboard')}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Profile Changes</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

          </main>
        </div>
      </div>

      {/* Interactive Video Call Modal when Doctor clicks "Join Video Call" */}
      {activeVideoCall && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl max-w-4xl w-full border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping"></span>
                <div>
                  <h3 className="text-sm font-bold">Live Consultation: {activeVideoCall.name}</h3>
                  <p className="text-[11px] text-slate-400">HD WebRTC Video • End-to-End Encrypted</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveVideoCall(null)}
                className="p-1.5 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[360px]">
              {/* Video Screen Area */}
              <div className="md:col-span-2 bg-slate-950 rounded-2xl border border-slate-800 relative flex items-center justify-center overflow-hidden">
                <div className="text-center space-y-2">
                  <div className="w-20 h-20 rounded-full bg-[#008198] text-white flex items-center justify-center font-bold text-2xl mx-auto shadow-lg animate-pulse">
                    {activeVideoCall.initials}
                  </div>
                  <h4 className="text-base font-bold text-white">{activeVideoCall.name}</h4>
                  <span className="text-xs text-emerald-400 block font-semibold">Video Connected (30 fps • 1080p)</span>
                </div>

                <div className="absolute bottom-4 right-4 w-28 h-20 bg-slate-800 border-2 border-teal-500 rounded-xl overflow-hidden flex items-center justify-center shadow-lg">
                  <span className="text-[10px] text-teal-300 font-bold">Doctor (You)</span>
                </div>
              </div>

              {/* Consultation Notes Scratchpad */}
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-teal-300 mb-2">Clinical Scratchpad</h4>
                  <textarea 
                    rows={8}
                    placeholder="Type clinical observations, symptoms, diagnosis notes..."
                    defaultValue={`Patient: ${activeVideoCall.name}\nChief Complaint: Routine follow-up\nBP: 122/78 mmHg\nNotes: Patient reports feeling well. Adhering to medication.`}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500 resize-none"
                  />
                </div>

                <button 
                  onClick={() => {
                    alert('Consultation notes saved to patient medical record!');
                    setActiveVideoCall(null);
                  }}
                  className="w-full py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold mt-3 shadow-md"
                >
                  Save & Complete Consult
                </button>
              </div>
            </div>

            {/* Video Controls Footer */}
            <div className="p-4 bg-slate-800 border-t border-slate-700 flex items-center justify-center space-x-4">
              <button className="p-3 rounded-full bg-slate-700 hover:bg-slate-600 text-white">
                <Mic className="w-5 h-5" />
              </button>
              <button className="p-3 rounded-full bg-slate-700 hover:bg-slate-600 text-white">
                <Video className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setActiveVideoCall(null)}
                className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-lg"
              >
                <Phone className="w-4 h-4 rotate-[135deg]" />
                <span>End Call</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DoctorExactDashboard;
