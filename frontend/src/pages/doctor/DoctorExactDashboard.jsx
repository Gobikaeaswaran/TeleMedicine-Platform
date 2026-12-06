import React, { useEffect, useState } from 'react';
import { 
  Calendar, Video, Clock, CheckCircle2, IndianRupee, Plus, 
  FileText, Send, User, ChevronRight, AlertCircle, Edit,
  Search, Bell, LayoutDashboard, Users, MessageSquare, CreditCard, 
  Settings, HelpCircle, Activity, Save, Check, Shield, Lock, 
  BellRing, X, Phone, Mic, MicOff, VideoOff, Download, RefreshCw, Trash2,
  Award, Building2, GraduationCap, Star, ShieldCheck, Globe, Upload, Eye, Stethoscope, LogOut
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import HospitalReportsSection from '../../components/HospitalReportsSection';
import CMCHISCardSection from '../../components/CMCHISCardSection';
import NotificationBell from '../../components/NotificationBell';
import NotificationsCenter, { getDemoNotificationsKey, pushDemoAppointmentNotification } from '../../components/NotificationsCenter';
import {
  fetchAssignedPatientCmchisCard,
  fetchAssignedPatientReports,
} from '../../utils/patientRecordsStore';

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
  const { token, user } = useAuth();
  const [activeNav, setActiveNav] = useState('Dashboard');
  
  // Interactive State
  const [rxPatient, setRxPatient] = useState('Sarah Johnson');
  const [rxDrug, setRxDrug] = useState('Lisinopril 10mg');
  const [rxDosage, setRxDosage] = useState('1 tablet daily');
  const [rxNotes, setRxNotes] = useState('');
  const [rxSent, setRxSent] = useState(false);
  const [showRxModal, setShowRxModal] = useState(false);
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
  const [appointmentsList, setAppointmentsList] = useState(() => {
    const base = [
      { id: 'apt-01', patientId: 'PAT-1021', initials: 'SJ', color: 'bg-teal-600', name: 'Sarah Johnson', info: '32 • Female', tag: 'Follow-up • Video Call', time: '09:30 AM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' },
      { id: 'apt-02', patientId: 'PAT-1045', initials: 'MC', color: 'bg-blue-600', name: 'Michael Chen', info: '45 • Male', tag: 'Consultation • New Patient', time: '10:15 AM • 45 mins', status: 'Pending', statusClass: 'text-amber-700 bg-amber-50 border border-amber-200' },
      { id: 'apt-03', patientId: 'PAT-1088', initials: 'PG', color: 'bg-purple-600', name: 'Priya Gupta', info: '28 • Female', tag: 'Review • Lab Results', time: '11:00 AM • 20 mins', status: 'Checked-in', statusClass: 'text-slate-700 bg-slate-100 border border-slate-200' },
      { id: 'apt-04', patientId: 'PAT-1092', initials: 'RK', color: 'bg-emerald-600', name: 'Robert Kim', info: '52 • Male', tag: 'Hypertension Follow-up', time: '02:00 PM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' },
      { id: 'apt-05', patientId: 'PAT-1104', initials: 'AL', color: 'bg-indigo-600', name: 'Anita Lopez', info: '39 • Female', tag: 'ECG Review & Advice', time: '03:30 PM • 30 mins', status: 'Confirmed', statusClass: 'text-teal-700 bg-teal-50 border border-teal-200' }
    ];
    try {
      const booked = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      if (Array.isArray(booked) && booked.length > 0) {
        const mapped = booked
          .filter((a) => a.status !== 'cancelled')
          .map((a) => ({
            id: a.id,
            patientId: 'pat_2841',
            initials: 'PK',
            color: 'bg-teal-700',
            name: 'Priya Kannan',
            info: 'Booked Patient',
            tag: `${a.mode || 'Video'} • ${a.doctor?.user?.full_name || 'Consultation'}`,
            time: `${a.appointment_date || 'Today'} • ${a.start_time || '12:00'}`,
            status: 'Confirmed',
            statusClass: 'text-teal-700 bg-teal-50 border border-teal-200',
          }));
        return [...mapped, ...base];
      }
    } catch {
      // ignore
    }
    return base;
  });

  const [selectedReportAppointment, setSelectedReportAppointment] = useState(null);
  const [assignedPatientReports, setAssignedPatientReports] = useState([]);
  const [assignedPatientCmchis, setAssignedPatientCmchis] = useState(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');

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

  // Doctor Profile State (Real-world Practo / Apollo 24/7 / Teladoc style)
  const [doctorProfile, setDoctorProfile] = useState(() => {
    const defaults = {
      name: 'Dr. Rajesh Sharma',
      qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi)',
      speciality: 'General Medicine',
      subSpeciality: 'Diabetology & Preventive Cardiology',
      licenseNumber: 'DMC-24819',
      licenseCouncil: 'Delhi Medical Council (NMC Verified)',
      passedOutYear: '2011',
      fee: 400,
      followUpFee: 200,
      freeFollowUpDays: '7',
      experience: 14,
      languages: 'English, Hindi, Punjabi',
      consultationModes: ['Video', 'Audio', 'Chat'],
      clinicName: 'TeleMedCare Specialty Clinic & Apollo Indraprastha',
      clinicCity: 'New Delhi, India',
      bio: 'Senior Consultant Physician with 14+ years of clinical experience in internal medicine, chronic hypertension, Type 2 diabetes, thyroid care, and preventive health.',
      email: 'dr.sharma@telemedicare.com',
      phone: '+91 98101 23456',
      acceptingPatients: true,
      verified: true,
      rating: 4.9,
      reviewCount: 248,
      totalConsultations: 1420,
      responseMinutes: 8,
      conditionsTreated: [
        'Type 2 Diabetes',
        'Hypertension (High BP)',
        'Thyroid Disorders',
        'Viral Fever & Infections',
        'Lipid & Cholesterol Care',
        'Migraine & Headache',
      ],
      education: [
        { degree: 'MD (Internal Medicine)', institution: 'AIIMS New Delhi', year: '2011' },
        { degree: 'MBBS', institution: 'Maulana Azad Medical College, Delhi', year: '2007' },
      ],
      affiliations: [
        { role: 'Senior Consultant Physician', hospital: 'Apollo Indraprastha Hospital, New Delhi', period: '2018 – Present' },
        { role: 'Attending Physician', hospital: 'Max Super Speciality Hospital, Saket', period: '2012 – 2018' },
      ],
      awards: [
        'Fellowship in Clinical Diabetology (RSSDI, 2016)',
        'Best Telemedicine Clinician Award (2024)',
        'Member, Association of Physicians of India (API)',
      ],
      credentialsUploaded: [
        { id: 'cred-1', name: 'NMC_Registration_DMC_24819.pdf', status: 'Verified' },
        { id: 'cred-2', name: 'MD_Internal_Medicine_AIIMS.pdf', status: 'Verified' },
      ],
    };
    try {
      const saved = JSON.parse(localStorage.getItem('telemed_doctor_profile') || 'null');
      return saved ? { ...defaults, ...saved } : defaults;
    } catch {
      return defaults;
    }
  });
  const [doctorProfileSaved, setDoctorProfileSaved] = useState(false);
  const [profilePreviewMode, setProfilePreviewMode] = useState(false);
  const [newConditionTag, setNewConditionTag] = useState('');
  const [newEducation, setNewEducation] = useState({ degree: '', institution: '', year: '' });
  const [newAffiliation, setNewAffiliation] = useState({ role: '', hospital: '', period: '' });

  const patientReviews = [
    { id: 'rev-1', patient: 'Priya K.', date: '2 days ago', rating: 5, tag: 'Diabetes Consultation', comment: 'Very patient listener. Explained my HbA1c report clearly and adjusted my diet and dosage without unnecessary tests.' },
    { id: 'rev-2', patient: 'Arjun M.', date: '1 week ago', rating: 5, tag: 'Hypertension Follow-up', comment: 'Joined the video call right on time. Digital prescription arrived immediately and BP is now well controlled.' },
    { id: 'rev-3', patient: 'Sneha R.', date: '2 weeks ago', rating: 4.8, tag: 'Viral Fever', comment: 'Accurate diagnosis and clear recovery timeline. Replied promptly during the 7-day free follow-up window.' },
  ];

  useEffect(() => {
    try {
      localStorage.setItem('telemed_doctor_profile', JSON.stringify(doctorProfile));
    } catch {
      // Ignore storage error
    }
  }, [doctorProfile]);

  const [rescheduleModalApt, setRescheduleModalApt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('12:00');
  const [doctorAptNotice, setDoctorAptNotice] = useState('');
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  const loadUnreadNotifications = async () => {
    if (!token || token.startsWith('demo_')) {
      try {
        const stored = JSON.parse(localStorage.getItem(getDemoNotificationsKey('doctor')) || 'null');
        if (Array.isArray(stored)) {
          setUnreadNotificationsCount(stored.filter((n) => n.status !== 'read').length);
        } else {
          setUnreadNotificationsCount(1);
        }
      } catch {
        setUnreadNotificationsCount(1);
      }
      return;
    }
    try {
      const { data } = await api.get('/notifications/', { params: { unread_only: true } });
      if (Array.isArray(data)) setUnreadNotificationsCount(data.length);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadUnreadNotifications();
    const onUpdated = () => loadUnreadNotifications();
    window.addEventListener('telemed_notifications_updated', onUpdated);
    return () => window.removeEventListener('telemed_notifications_updated', onUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const loadDoctorAppointments = () => {
    if (!token || token.startsWith('demo_')) return;
    api
      .get('/appointments/my-appointments')
      .then(({ data }) => {
        if (!Array.isArray(data) || data.length === 0) return;
        const mapped = data.map((apt) => {
          const pName = apt.patient?.user?.full_name || 'Assigned Patient';
          const initials = pName
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          const st = String(apt.status || 'confirmed').toLowerCase();
          return {
            id: apt.id,
            patientId: apt.patient_id,
            appointment_date: apt.appointment_date,
            start_time: apt.start_time,
            end_time: apt.end_time,
            initials: initials || 'PT',
            color: st === 'cancelled' ? 'bg-red-500' : st === 'completed' ? 'bg-emerald-600' : 'bg-teal-600',
            name: pName,
            info: `${apt.consultation_mode === 'in_person' ? 'In-person' : apt.consultation_mode || 'Online'} Consultation`,
            tag: apt.ai_intake_summary || apt.patient_notes || 'Assigned Appointment',
            time: `${apt.appointment_date} • ${apt.start_time}`,
            status: st.toUpperCase(),
            rawStatus: st,
            statusClass:
              st === 'cancelled'
                ? 'text-red-700 bg-red-50 border border-red-200'
                : st === 'completed'
                  ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                  : 'text-teal-700 bg-teal-50 border border-teal-200',
          };
        });
        setAppointmentsList(mapped);
      })
      .catch(() => {
        // Keep demo appointments fallback if backend is offline
      });
  };

  useEffect(() => {
    loadDoctorAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id]);

  const handleDoctorCancelApt = async (apt) => {
    if (token && !token.startsWith('demo_')) {
      try {
        await api.patch(`/appointments/${apt.id}/cancel`);
        loadDoctorAppointments();
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch (err) {
        console.error('Cancel error:', err);
      }
    } else {
      setAppointmentsList((prev) =>
        prev.map((a) =>
          a.id === apt.id
            ? { ...a, status: 'CANCELLED', rawStatus: 'cancelled', statusClass: 'text-red-700 bg-red-50 border border-red-200' }
            : a
        )
      );
      pushDemoAppointmentNotification('doctor', {
        id: `notif-doc-cancel-${Date.now()}`,
        appointment_id: apt.id,
        notification_type: 'appointment.cancelled',
        reminder_stage: 'cancelled',
        channel: 'in_app',
        title: 'Patient Appointment Cancelled',
        body: `Appointment with ${apt.name} (${apt.time}) was cancelled and reminders stopped.`,
        action_url: '/doctor/dashboard',
        status: 'sent',
        created_at: new Date().toISOString(),
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
    }
    setDoctorAptNotice(`Appointment with ${apt.name} cancelled. Both patient and doctor were notified.`);
    setTimeout(() => setDoctorAptNotice(''), 4000);
  };

  const handleDoctorCompleteApt = async (apt) => {
    if (token && !token.startsWith('demo_')) {
      try {
        await api.patch(`/appointments/${apt.id}/complete`);
        loadDoctorAppointments();
      } catch (err) {
        console.error('Complete error:', err);
      }
    } else {
      setAppointmentsList((prev) =>
        prev.map((a) =>
          a.id === apt.id
            ? { ...a, status: 'COMPLETED', rawStatus: 'completed', statusClass: 'text-emerald-700 bg-emerald-50 border border-emerald-200' }
            : a
        )
      );
    }
    setDoctorAptNotice(`Marked consultation with ${apt.name} completed. Remaining reminders stopped.`);
    setTimeout(() => setDoctorAptNotice(''), 4000);
  };

  const handleDoctorRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleModalApt) return;
    const [hh, mm] = rescheduleTime.split(':').map(Number);
    const endDt = new Date(2000, 0, 1, hh, mm + 30);
    const endTime = `${String(endDt.getHours()).padStart(2, '0')}:${String(endDt.getMinutes()).padStart(2, '0')}`;

    if (token && !token.startsWith('demo_')) {
      try {
        await api.patch(`/appointments/${rescheduleModalApt.id}/reschedule`, {
          appointment_date: rescheduleDate,
          start_time: rescheduleTime,
          end_time: endTime,
        });
        loadDoctorAppointments();
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch (err) {
        console.error('Reschedule error:', err);
      }
    } else {
      setAppointmentsList((prev) =>
        prev.map((a) =>
          a.id === rescheduleModalApt.id
            ? { ...a, appointment_date: rescheduleDate, start_time: rescheduleTime, end_time: endTime, time: `${rescheduleDate} • ${rescheduleTime}`, status: 'CONFIRMED', rawStatus: 'confirmed' }
            : a
        )
      );
      pushDemoAppointmentNotification('doctor', {
        id: `notif-doc-resch-${Date.now()}`,
        appointment_id: rescheduleModalApt.id,
        notification_type: 'appointment.rescheduled',
        reminder_stage: 'rescheduled',
        channel: 'in_app',
        title: 'Patient Appointment Rescheduled',
        body: `Appointment with ${rescheduleModalApt.name} moved to ${rescheduleDate} at ${rescheduleTime}.`,
        action_url: '/doctor/dashboard',
        status: 'sent',
        created_at: new Date().toISOString(),
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
    }
    setDoctorAptNotice(`Appointment with ${rescheduleModalApt.name} rescheduled to ${rescheduleDate} at ${rescheduleTime}.`);
    setRescheduleModalApt(null);
    setTimeout(() => setDoctorAptNotice(''), 4000);
  };

  const loadAssignedReports = async (apt) => {
    if (!apt) return;
    setSelectedReportAppointment(apt);
    setReportsLoading(true);
    setReportsError('');
    try {
      const [list, cmchis] = await Promise.all([
        fetchAssignedPatientReports({
          appointmentId: apt.id,
          patientId: apt.patientId,
          patientName: apt.name,
          token,
        }),
        fetchAssignedPatientCmchisCard({
          appointmentId: apt.id,
          patientId: apt.patientId,
          patientName: apt.name,
          token,
        }),
      ]);
      setAssignedPatientReports(list);
      setAssignedPatientCmchis(cmchis);
    } catch (err) {
      setAssignedPatientReports([]);
      setAssignedPatientCmchis(null);
      setReportsError(err?.message || 'Unable to load patient medical reports.');
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedReportAppointment && appointmentsList.length > 0) {
      loadAssignedReports(appointmentsList[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentsList]);

  useEffect(() => {
    const onUpdated = () => {
      if (selectedReportAppointment) loadAssignedReports(selectedReportAppointment);
    };
    window.addEventListener('telemed_patient_data_updated', onUpdated);
    return () => window.removeEventListener('telemed_patient_data_updated', onUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReportAppointment, token]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Appointments', icon: Calendar },
    { name: 'Notifications', icon: Bell, badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : null },
    { name: 'Patients', icon: Users },
    { name: 'Patient Medical Reports', icon: FileText },
    { name: 'Messages', icon: MessageSquare, badge: 5 },
    { name: 'Availability', icon: Clock },
    { name: 'Billing', icon: IndianRupee },
    { name: 'Doctor Profile', icon: User },
    { name: 'Settings', icon: Settings },
  ];

  return (
    <div className="bg-[#eef2f6] text-slate-800 font-sans p-3 sm:p-5 antialiased h-screen overflow-hidden flex flex-col">
      <div className="max-w-[1360px] w-full flex-1 min-h-0 mx-auto bg-white rounded-[24px] shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">
        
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

            <NotificationBell
              variant="dark"
              role="doctor"
              onViewAll={() => setActiveNav('Notifications')}
              onActionNavigate={(url) => {
                if (url?.includes('/appointments')) setActiveNav('Appointments');
                else setActiveNav('Notifications');
              }}
            />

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
            </div>
          </div>
        </header>

        {/* Body Layout */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Left Menu Sidebar */}
          <aside className="w-56 bg-white border-r border-slate-100 flex flex-col justify-between p-4 flex-shrink-0 h-full overflow-hidden">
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

            <div className="pt-3 border-t border-slate-100">
              <button
                onClick={onLogout}
                className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>

          </aside>

          {/* Right Main Content Area */}
          <main className="flex-1 min-h-0 bg-[#f4f7fa] p-6 lg:p-7 space-y-5 overflow-y-auto">
            
            {/* 1. DASHBOARD VIEW (Mockup 2 Exact Match) */}
            {activeNav === 'Dashboard' && (
              <>
                {/* Greeting & Subtitle */}
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Doctor Dashboard</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Welcome back, {doctorProfile.name} — here's your overview and schedule for today</p>
                </div>

                {/* Particular Doctor Overall Appointments KPI Strip */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      {doctorProfile.name} — Overall Appointments
                    </span>
                    <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/70">
                      {doctorProfile.speciality} • {doctorProfile.licenseNumber}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-[#008198]" />
                          <span>My Overall Appointments</span>
                        </div>
                        <span className="text-2xl font-black text-slate-900 block mt-0.5">
                          {((doctorProfile.totalConsultations || 1420) + 18).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-teal-700 font-bold">{doctorProfile.name}&apos;s total</span>
                      </div>
                    </div>

                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>My Overall Completed</span>
                        </div>
                        <span className="text-2xl font-black text-slate-900 block mt-0.5">
                          {(doctorProfile.totalConsultations || 1420).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold">
                          {(((doctorProfile.totalConsultations || 1420) / ((doctorProfile.totalConsultations || 1420) + 18)) * 100).toFixed(1)}% completion rate
                        </span>
                      </div>
                    </div>

                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span>My Overall Pending <span className="bg-amber-100 text-amber-800 px-1.5 rounded-full text-[9px] font-bold">18</span></span>
                        </div>
                        <span className="text-2xl font-black text-slate-900 block mt-0.5">18</span>
                        <span className="text-[10px] text-slate-500 font-semibold">Your upcoming schedule</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Today's Appointments KPI Strip */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Today's Summary</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                          <span>Today's Completed</span>
                        </div>
                        <span className="text-2xl font-black text-slate-900 block mt-0.5">3</span>
                        <span className="text-[10px] text-slate-500 font-semibold">50% completed</span>
                      </div>
                    </div>

                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-1 text-slate-500 text-[10px] font-semibold">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Today's Pending <span className="bg-amber-100 text-amber-800 px-1.5 rounded-full text-[9px] font-bold">3</span></span>
                        </div>
                        <span className="text-2xl font-black text-slate-900 block mt-0.5">3</span>
                        <span className="text-[10px] text-slate-500 font-semibold">Upcoming today</span>
                      </div>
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
                        {appointmentsList.slice(0, 4).map((apt, idx) => (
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

                            <div className="flex items-center space-x-2">
                              <div className="text-right mr-1">
                                <span className="text-xs font-bold text-slate-800 block">{apt.time}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full inline-block mt-0.5 ${apt.statusClass}`}>
                                  {apt.status}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  loadAssignedReports(apt);
                                  setActiveNav('Patient Medical Reports');
                                }}
                                className="px-2.5 py-1.5 bg-white border border-teal-200 hover:bg-teal-50 text-teal-800 rounded-lg text-[11px] font-bold flex items-center space-x-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Reports</span>
                              </button>
                              <button 
                                onClick={() => {
                                  loadAssignedReports(apt);
                                  setActiveVideoCall(apt);
                                }}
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

                  {/* Right Column (Availability & Fees) */}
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
                          <IndianRupee className="w-3.5 h-3.5 text-teal-600" />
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
                    {doctorAptNotice && (
                      <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>{doctorAptNotice}</span>
                      </div>
                    )}
                    {appointmentsList.map((apt) => (
                      <div key={apt.id} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:bg-slate-50 transition-colors">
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

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-right mr-1">
                            <span className="text-sm font-bold text-slate-800 block">{apt.time}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${apt.statusClass}`}>
                              {apt.status}
                            </span>
                          </div>
                          {!['CANCELLED', 'COMPLETED'].includes(String(apt.status).toUpperCase()) && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleModalApt(apt);
                                  setRescheduleDate(apt.appointment_date || new Date().toISOString().slice(0, 10));
                                  setRescheduleTime(apt.start_time || '12:00');
                                }}
                                className="px-2.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-[11px] font-bold"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDoctorCompleteApt(apt)}
                                className="px-2.5 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-[11px] font-bold"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDoctorCancelApt(apt)}
                                className="px-2.5 py-2 bg-white border border-red-200 hover:bg-red-50 text-red-600 rounded-xl text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              loadAssignedReports(apt);
                              setActiveNav('Patient Medical Reports');
                            }}
                            className="px-3 py-2 bg-white border border-teal-200 hover:bg-teal-50 text-teal-800 rounded-xl text-xs font-bold flex items-center space-x-1.5"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Medical Reports</span>
                          </button>
                          <button 
                            onClick={() => {
                              loadAssignedReports(apt);
                              setActiveVideoCall(apt);
                            }}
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
                              type="button"
                              onClick={() => {
                                const matchedApt =
                                  appointmentsList.find((a) => a.name === p.name) || {
                                    id: `apt-${p.id}`,
                                    patientId: p.id,
                                    name: p.name,
                                    time: p.lastVisit,
                                  };
                                loadAssignedReports(matchedApt);
                                setActiveNav('Patient Medical Reports');
                              }}
                              className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-[10px] font-bold"
                            >
                              Reports
                            </button>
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
                                setShowRxModal(true);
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

            {/* 3b. PATIENT MEDICAL REPORTS TAB (Authorized Assigned Appointments Only) */}
            {activeNav === 'Patient Medical Reports' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                      <FileText className="w-5 h-5 text-[#008198]" />
                      <span>Patient Medical Reports</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Authorized view of medical reports and CMCHIS insurance card for your assigned consultation patients
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold self-start sm:self-auto"
                  >
                    ← Back to Dashboard
                  </button>
                </div>

                {/* Assigned Appointment / Patient Switcher */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Select Assigned Patient Consultation
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {appointmentsList.map((apt) => {
                      const active = selectedReportAppointment?.id === apt.id;
                      return (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => loadAssignedReports(apt)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-2 ${
                            active
                              ? 'bg-[#008198] text-white border-[#008198] shadow-xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50'
                          }`}
                        >
                          <span>{apt.name}</span>
                          <span className={`text-[10px] font-semibold ${active ? 'text-teal-100' : 'text-slate-400'}`}>
                            ({apt.time})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {reportsError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-xs font-bold flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{reportsError}</span>
                  </div>
                )}

                {reportsLoading ? (
                  <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-xs text-slate-500">
                    Loading patient medical reports...
                  </div>
                ) : (
                  <div className="space-y-5">
                    <CMCHISCardSection
                      card={assignedPatientCmchis}
                      token={token}
                      patientName={selectedReportAppointment?.name || 'Assigned Patient'}
                      readOnly={true}
                    />
                    <HospitalReportsSection
                      records={assignedPatientReports}
                      token={token}
                      patientName={selectedReportAppointment?.name || 'Assigned Patient'}
                      readOnly={true}
                      title={`Patient Medical Reports — ${selectedReportAppointment?.name || 'Patient'}`}
                      subtitle={`Showing reports for assigned appointment (${selectedReportAppointment?.time || 'Active'}) • Sorted newest first`}
                    />
                  </div>
                )}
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

            {/* NOTIFICATIONS TAB */}
            {activeNav === 'Notifications' && (
              <NotificationsCenter
                role="doctor"
                token={token}
                onActionNavigate={(url) => {
                  if (url?.includes('/appointments')) setActiveNav('Appointments');
                  else setActiveNav('Dashboard');
                }}
              />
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
                      <IndianRupee className="w-5 h-5 text-[#008198]" />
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
                      <IndianRupee className="w-4 h-4 text-teal-600" />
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
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Follow-up Fee (₹)</label>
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

            {/* 10. DOCTOR PROFILE TAB (Real-world Practo / Apollo 24/7 / Teladoc style) */}
            {activeNav === 'Doctor Profile' && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <User className="w-5 h-5 text-[#008198]" />
                      <span>Doctor Professional Profile</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manage NMC credentials, education, hospital affiliations, specialties treated, and patient-facing profile
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setProfilePreviewMode((prev) => !prev)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-colors ${
                        profilePreviewMode
                          ? 'bg-[#008198] text-white border-[#008198]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{profilePreviewMode ? 'Edit Profile' : 'Preview Public Profile'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav('Dashboard')}
                      className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      ← Back to Dashboard
                    </button>
                  </div>
                </div>

                {doctorProfileSaved && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Doctor profile changes saved and synced across the platform!</span>
                  </div>
                )}

                {/* Real-World Profile Hero Card (Trust Badges + Metrics) */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start space-x-4">
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#008198] to-teal-700 text-white flex items-center justify-center font-black text-2xl shadow-md flex-shrink-0">
                        {doctorProfile.name.split(' ').map(n => n[0]).join('').substring(0, 2) || 'DR'}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-slate-900">{doctorProfile.name}</h3>
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e6f7f5] text-[#008170] border border-[#a3e3d9]">
                            <ShieldCheck className="w-3 h-3" />
                            <span>NMC VERIFIED</span>
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            doctorProfile.acceptingPatients ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {doctorProfile.acceptingPatients ? 'Online • Accepting Patients' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#008198]">
                          {doctorProfile.speciality} • {doctorProfile.subSpeciality}
                        </p>
                        <p className="text-xs text-slate-600">{doctorProfile.qualifications}</p>
                        <p className="text-[11px] text-slate-500">
                          Reg No: <strong className="text-slate-700">{doctorProfile.licenseNumber}</strong> ({doctorProfile.licenseCouncil}) • {doctorProfile.clinicName}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right flex-shrink-0 bg-teal-50/70 border border-teal-100 rounded-2xl p-3">
                      <span className="text-[10px] font-bold text-teal-800 uppercase block">Video Fee</span>
                      <span className="text-2xl font-black text-slate-900">₹{doctorProfile.fee}</span>
                      <span className="text-[10px] text-teal-700 block font-semibold">
                        Free follow-up: {doctorProfile.freeFollowUpDays === '0' ? 'None' : `${doctorProfile.freeFollowUpDays} days`}
                      </span>
                    </div>
                  </div>

                  {/* Trust & KPI Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Rating</span>
                      <span className="text-base font-black text-slate-900 flex items-center space-x-1 mt-0.5">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span>{doctorProfile.rating}</span>
                        <span className="text-[11px] font-normal text-slate-500">({doctorProfile.reviewCount} reviews)</span>
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Experience</span>
                      <span className="text-base font-black text-slate-900 mt-0.5 block">{doctorProfile.experience}+ Years</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Consultations</span>
                      <span className="text-base font-black text-slate-900 mt-0.5 block">{doctorProfile.totalConsultations.toLocaleString()}+</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Avg Response</span>
                      <span className="text-base font-black text-emerald-700 mt-0.5 block">~{doctorProfile.responseMinutes} mins</span>
                    </div>
                  </div>
                </div>

                {profilePreviewMode ? (
                  /* ── PUBLIC PATIENT-FACING VIEW ── */
                  <div className="space-y-5">
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">About {doctorProfile.name}</h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{doctorProfile.bio}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="text-[11px] text-slate-500 font-semibold flex items-center space-x-1">
                          <Globe className="w-3.5 h-3.5 text-[#008198]" />
                          <span>Languages: {doctorProfile.languages}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold flex items-center space-x-1">
                          <Video className="w-3.5 h-3.5 text-[#008198]" />
                          <span>Modes: {doctorProfile.consultationModes.join(', ')}</span>
                        </span>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                        <Stethoscope className="w-4 h-4 text-[#008198]" />
                        <span>Conditions & Services Treated</span>
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {doctorProfile.conditionsTreated.map((tag) => (
                          <span key={tag} className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <GraduationCap className="w-4 h-4 text-[#008198]" />
                          <span>Education & Training</span>
                        </h4>
                        <div className="space-y-2.5">
                          {doctorProfile.education.map((edu, i) => (
                            <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                              <span className="font-bold text-slate-900 block">{edu.degree}</span>
                              <span className="text-[11px] text-slate-500">{edu.institution} • {edu.year}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <Building2 className="w-4 h-4 text-[#008198]" />
                          <span>Hospital Affiliations</span>
                        </h4>
                        <div className="space-y-2.5">
                          {doctorProfile.affiliations.map((aff, i) => (
                            <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                              <span className="font-bold text-slate-900 block">{aff.role}</span>
                              <span className="text-[11px] text-slate-600 block">{aff.hospital}</span>
                              <span className="text-[10px] text-slate-400">{aff.period}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Patient Reviews Section */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span>Verified Patient Reviews ({doctorProfile.reviewCount})</span>
                        </h4>
                        <span className="text-xs font-bold text-emerald-700">98% patients recommend</span>
                      </div>
                      <div className="space-y-2.5">
                        {patientReviews.map((rev) => (
                          <div key={rev.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{rev.patient} <span className="text-[10px] font-semibold text-teal-700">• {rev.tag}</span></span>
                              <span className="text-[10px] text-slate-400">{rev.date} • {rev.rating}★</span>
                            </div>
                            <p className="text-slate-600 leading-relaxed">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ── FULL REAL-WORLD EDITABLE PROFILE ── */
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setDoctorProfileSaved(true);
                      setTimeout(() => setDoctorProfileSaved(false), 3000);
                    }}
                    className="space-y-5"
                  >
                    {/* 1. Core Credentials & NMC Registration */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-[#008198]" />
                        <span>Clinical Identity & NMC Registration</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Medical Speciality</label>
                          <select
                            value={doctorProfile.speciality}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, speciality: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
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
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Sub-Speciality / Focus</label>
                          <input
                            type="text"
                            value={doctorProfile.subSpeciality}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, subSpeciality: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">SMC / NMC License Number</label>
                          <input
                            type="text"
                            value={doctorProfile.licenseNumber}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, licenseNumber: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">State Medical Council</label>
                          <input
                            type="text"
                            value={doctorProfile.licenseCouncil}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, licenseCouncil: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Qualifications</label>
                          <input
                            type="text"
                            value={doctorProfile.qualifications}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, qualifications: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Years of Experience</label>
                          <input
                            type="number"
                            value={doctorProfile.experience}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, experience: Number(e.target.value) })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Consultation Fees, Modes & Clinic Info (INR ₹) */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                        <IndianRupee className="w-4 h-4 text-[#008198]" />
                        <span>Consultation Modes, Fees (₹) & Clinic Practice</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Video Consultation Fee (₹)</label>
                          <input
                            type="number"
                            required
                            value={doctorProfile.fee}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, fee: Number(e.target.value) })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Follow-up Fee (₹)</label>
                          <input
                            type="number"
                            value={doctorProfile.followUpFee}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, followUpFee: Number(e.target.value) })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Free Follow-up Window</label>
                          <select
                            value={doctorProfile.freeFollowUpDays}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, freeFollowUpDays: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          >
                            <option value="0">No free follow-up</option>
                            <option value="3">3 Days Free Follow-up</option>
                            <option value="7">7 Days Free Follow-up</option>
                            <option value="14">14 Days Free Follow-up</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Primary Hospital / Clinic Name</label>
                          <input
                            type="text"
                            value={doctorProfile.clinicName}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, clinicName: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Languages Spoken</label>
                          <input
                            type="text"
                            value={doctorProfile.languages}
                            onChange={(e) => setDoctorProfile({ ...doctorProfile, languages: e.target.value })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Consultation Modes Offered</label>
                        <div className="flex flex-wrap gap-2">
                          {['Video', 'Audio', 'Chat', 'In-Person Clinic'].map((mode) => {
                            const active = doctorProfile.consultationModes.includes(mode);
                            return (
                              <button
                                key={mode}
                                type="button"
                                onClick={() =>
                                  setDoctorProfile((p) => ({
                                    ...p,
                                    consultationModes: active
                                      ? p.consultationModes.filter((m) => m !== mode)
                                      : [...p.consultationModes, mode],
                                  }))
                                }
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                                  active
                                    ? 'bg-[#008198] text-white border-[#008198]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300'
                                }`}
                              >
                                {mode}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Doctor Bio & Practice Summary</label>
                        <textarea
                          rows={3}
                          value={doctorProfile.bio}
                          onChange={(e) => setDoctorProfile({ ...doctorProfile, bio: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                        />
                      </div>
                    </div>

                    {/* 3. Conditions Treated (Tags) */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                        <Stethoscope className="w-4 h-4 text-[#008198]" />
                        <span>Conditions Treated & Specializations</span>
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {doctorProfile.conditionsTreated.map((tag) => (
                          <span key={tag} className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                            <span>{tag}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDoctorProfile((p) => ({
                                  ...p,
                                  conditionsTreated: p.conditionsTreated.filter((c) => c !== tag),
                                }))
                              }
                              className="text-teal-600 hover:text-red-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newConditionTag}
                          onChange={(e) => setNewConditionTag(e.target.value)}
                          placeholder="Add a condition or procedure (e.g. ECG Review, Asthma)..."
                          className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newConditionTag.trim()) return;
                            if (!doctorProfile.conditionsTreated.includes(newConditionTag.trim())) {
                              setDoctorProfile((p) => ({
                                ...p,
                                conditionsTreated: [...p.conditionsTreated, newConditionTag.trim()],
                              }));
                            }
                            setNewConditionTag('');
                          }}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                        >
                          + Add
                        </button>
                      </div>
                    </div>

                    {/* 4. Education & Hospital Affiliations */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <GraduationCap className="w-4 h-4 text-[#008198]" />
                          <span>Education & Degrees</span>
                        </h3>
                        <div className="space-y-2">
                          {doctorProfile.education.map((edu, idx) => (
                            <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-slate-900 block">{edu.degree}</span>
                                <span className="text-[10px] text-slate-500">{edu.institution} • {edu.year}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDoctorProfile((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }))}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <input type="text" placeholder="Degree" value={newEducation.degree} onChange={(e) => setNewEducation(ed => ({ ...ed, degree: e.target.value }))} className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                          <input type="text" placeholder="College" value={newEducation.institution} onChange={(e) => setNewEducation(ed => ({ ...ed, institution: e.target.value }))} className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                          <div className="flex gap-1">
                            <input type="text" placeholder="Year" value={newEducation.year} onChange={(e) => setNewEducation(ed => ({ ...ed, year: e.target.value }))} className="w-14 p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newEducation.degree.trim() || !newEducation.institution.trim()) return;
                                setDoctorProfile((p) => ({ ...p, education: [...p.education, { ...newEducation }] }));
                                setNewEducation({ degree: '', institution: '', year: '' });
                              }}
                              className="px-2 bg-teal-600 text-white rounded-lg text-[11px] font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <Building2 className="w-4 h-4 text-[#008198]" />
                          <span>Hospital Affiliations</span>
                        </h3>
                        <div className="space-y-2">
                          {doctorProfile.affiliations.map((aff, idx) => (
                            <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-slate-900 block">{aff.role}</span>
                                <span className="text-[10px] text-slate-500">{aff.hospital} ({aff.period})</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDoctorProfile((p) => ({ ...p, affiliations: p.affiliations.filter((_, i) => i !== idx) }))}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <input type="text" placeholder="Role" value={newAffiliation.role} onChange={(e) => setNewAffiliation(a => ({ ...a, role: e.target.value }))} className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                          <input type="text" placeholder="Hospital" value={newAffiliation.hospital} onChange={(e) => setNewAffiliation(a => ({ ...a, hospital: e.target.value }))} className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                          <div className="flex gap-1">
                            <input type="text" placeholder="Years" value={newAffiliation.period} onChange={(e) => setNewAffiliation(a => ({ ...a, period: e.target.value }))} className="w-16 p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px]" />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newAffiliation.role.trim() || !newAffiliation.hospital.trim()) return;
                                setDoctorProfile((p) => ({ ...p, affiliations: [...p.affiliations, { ...newAffiliation }] }));
                                setNewAffiliation({ role: '', hospital: '', period: '' });
                              }}
                              className="px-2 bg-teal-600 text-white rounded-lg text-[11px] font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5. Verification Certificates & Awards */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                          <Award className="w-4 h-4 text-[#008198]" />
                          <span>Verification Certificates & Awards</span>
                        </h3>
                        <label className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-[11px] font-bold cursor-pointer flex items-center space-x-1">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Certificate</span>
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setDoctorProfile((p) => ({
                                ...p,
                                credentialsUploaded: [
                                  ...p.credentialsUploaded,
                                  { id: `cred-${Date.now()}`, name: file.name, status: 'Pending Review' },
                                ],
                              }));
                            }}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {doctorProfile.credentialsUploaded.map((cred) => (
                          <div key={cred.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800 truncate pr-2">{cred.name}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold flex-shrink-0 ${
                              cred.status === 'Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>{cred.status}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Awards & Medical Memberships</span>
                        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                          {doctorProfile.awards.map((award, idx) => (
                            <li key={idx}>{award}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Save Bar */}
                    <div className="flex items-center justify-end space-x-3 pt-2">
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
                )}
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

              {/* Consultation Notes & Patient Medical Reports Sidebar */}
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700 flex flex-col justify-between space-y-3">
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-bold text-teal-300 mb-2">Clinical Scratchpad</h4>
                    <textarea 
                      rows={5}
                      placeholder="Type clinical observations, symptoms, diagnosis notes..."
                      defaultValue={`Patient: ${activeVideoCall.name}\nChief Complaint: Routine follow-up\nBP: 122/78 mmHg\nNotes: Patient reports feeling well. Adhering to medication.`}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500 resize-none"
                    />
                  </div>

                  {/* Assigned Patient Medical Reports inside Video Consultation */}
                  <div className="pt-2 border-t border-slate-700/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-bold text-teal-300 uppercase tracking-wider">
                        Patient Medical Reports ({assignedPatientReports.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideoCall(null);
                          setActiveNav('Patient Medical Reports');
                        }}
                        className="text-[10px] font-bold text-sky-300 hover:underline"
                      >
                        Open Full View →
                      </button>
                    </div>
                    {assignedPatientReports.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No reports uploaded by this patient.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {assignedPatientReports.map((rep) => (
                          <div key={rep.id} className="p-2 rounded-xl bg-slate-900/90 border border-slate-700 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-white truncate">{rep.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {rep.record_type} • {rep.report_date || (rep.created_at || '').slice(0, 10)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveVideoCall(null);
                                setActiveNav('Patient Medical Reports');
                              }}
                              className="px-2 py-1 bg-teal-700 hover:bg-teal-600 text-white rounded-lg text-[10px] font-bold flex-shrink-0"
                            >
                              Preview
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button 
                  onClick={() => {
                    alert('Consultation notes saved to patient medical record!');
                    setActiveVideoCall(null);
                  }}
                  className="w-full py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold shadow-md"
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

      {/* Interactive Write Prescription Modal (opened from Patients tab) */}
      {showRxModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowRxModal(false);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 bg-[#005f73] text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-teal-200" />
                <h3 className="text-sm font-bold">Write Prescription</h3>
              </div>
              <button onClick={() => setShowRxModal(false)} className="p-1 rounded-lg hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendRx} className="p-5 space-y-3">
              {rxSent && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Prescription sent to patient successfully!</span>
                </div>
              )}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Patient</label>
                <select
                  value={rxPatient}
                  onChange={(e) => setRxPatient(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  {patientsList.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Medication</label>
                <input
                  type="text"
                  required
                  value={rxDrug}
                  onChange={(e) => setRxDrug(e.target.value)}
                  placeholder="e.g. Lisinopril 10mg"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dosage & Frequency</label>
                <input
                  type="text"
                  required
                  value={rxDosage}
                  onChange={(e) => setRxDosage(e.target.value)}
                  placeholder="e.g. 1 tablet daily"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Clinical Notes</label>
                <input
                  type="text"
                  value={rxNotes}
                  onChange={(e) => setRxNotes(e.target.value)}
                  placeholder="Add instructions for the patient..."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRxModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#008198] hover:bg-[#006e82] text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send to Patient</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {rescheduleModalApt && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRescheduleModalApt(null);
          }}
        >
          <form
            onSubmit={handleDoctorRescheduleSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 text-[#008198]" />
                <span>Reschedule Patient Appointment</span>
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleModalApt(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Patient: <strong className="text-slate-800">{rescheduleModalApt.name}</strong>
            </p>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">New Date</label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">New Start Time</label>
              <input
                type="time"
                required
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleModalApt(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#008198] hover:bg-[#006e82] text-white rounded-xl text-xs font-bold shadow-sm"
              >
                Confirm Reschedule
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

export default DoctorExactDashboard;
