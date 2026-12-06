import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { 
  Calendar, Video, Clock, Search, Stethoscope, Sparkles, 
  Baby, HeartPulse, Pill, ArrowRight, CheckCircle2, ChevronDown,
  Globe, Bell, Activity, LayoutDashboard, FileText, FileSpreadsheet, 
  CreditCard, MessageSquare, Settings, HelpCircle, LogOut, Check,
  User, ShieldCheck, Phone, Mail, AlertTriangle, Download, X,
  ShoppingBag, Truck, TestTube, Star, AlertCircle, XCircle
} from 'lucide-react';

const PatientExactDashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { currentLang, setCurrentLang } = useLanguage();
  
  // Navigation State - synced with location if available
  const [activeNav, setActiveNav] = useState(() => {
    if (location.pathname.includes('/appointments')) return 'Appointments';
    if (location.pathname.includes('/find-doctors')) return 'Find Doctor';
    if (location.pathname.includes('/prescriptions')) return 'My Prescriptions';
    if (location.pathname.includes('/records')) return 'Health Records';
    return 'Dashboard';
  });

  const [langDropdown, setLangDropdown] = useState(false);
  const [appointmentsFilter, setAppointmentsFilter] = useState('upcoming');

  // Interactive Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [pharmacyOrderSuccess, setPharmacyOrderSuccess] = useState(false);

  // Patient Info & Profile State
  const [patientProfile, setPatientProfile] = useState({
    name: user?.fullName || 'Priya Kannan',
    email: user?.email || 'priya.kannan@telemed.com',
    phone: '+91 98765 43210',
    dob: '1996-05-14',
    gender: 'Female',
    bloodGroup: 'B+',
    allergies: 'Penicillin, Dust Mites',
    emergencyContact: 'Ramesh Kannan (+91 98765 11223)',
    address: '42, Green Park Avenue, Anna Nagar, Chennai, Tamil Nadu - 600040',
    abhaId: '91-4820-9921-3481'
  });
  const [profileSaved, setProfileSaved] = useState(false);

  const patientName = patientProfile.name;
  const patientInitials = patientName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'PK';
  const patientId = 'PAT-PAT_28';

  // Demo Appointments State
  const [appointments, setAppointments] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Doctor Booking State (Choosing Patient Available Date & Time)
  const [selectedDoctor, setSelectedDoctor] = useState({
    id: 'doc-01',
    initial: 'R',
    name: 'Dr. Rajesh Sharma',
    speciality: 'General Medicine',
    qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi) • 14 yrs exp',
    council: 'Council: Delhi Medical Council (DMC-24819)',
    bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.',
    fee: 400,
    rating: 5.0
  });

  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
  });
  const [selectedSlot, setSelectedSlot] = useState({ start: '12:00', end: '12:30' });
  const [paymentMethod, setPaymentMethod] = useState('upi');

  const doctorsList = [
    {
      id: 'doc-01',
      initial: 'R',
      name: 'Dr. Rajesh Sharma',
      speciality: 'General Medicine',
      qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi) • 14 yrs exp',
      council: 'Council: Delhi Medical Council (DMC-24819)',
      bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.',
      fee: 400,
      rating: 5.0,
      languages: ['English', 'Hindi', 'Punjabi']
    },
    {
      id: 'doc-02',
      initial: 'A',
      name: 'Dr. Ananya Iyer',
      speciality: 'Dermatology',
      qualifications: 'MBBS, DVD, MD (Dermatology) • 10 yrs exp',
      council: 'Council: Tamil Nadu Medical Council (TMC-78902)',
      bio: 'Cosmetologist and Dermatologist with extensive experience in pediatric dermatology, acne, and allergy care.',
      fee: 699,
      rating: 4.9,
      languages: ['English', 'Tamil', 'Hindi']
    }
  ];

  const timeSlots = [
    { start: '09:00', end: '09:30' },
    { start: '09:30', end: '10:00' },
    { start: '10:00', end: '10:30' },
    { start: '10:30', end: '11:00' },
    { start: '11:00', end: '11:30' },
    { start: '12:00', end: '12:30' },
    { start: '13:00', end: '13:30' },
    { start: '14:00', end: '14:30' },
    { start: '15:00', end: '15:30' },
    { start: '16:00', end: '16:30' },
    { start: '16:30', end: '17:00' }
  ];

  // Prescriptions List
  const [prescriptions] = useState([
    { id: 'RX-9921', drug: 'Paracetamol 650mg', dosage: '1-0-1 after food', duration: '3 days', doctor: 'Dr. Rajesh Sharma', date: 'Today', status: 'Active' },
    { id: 'RX-8841', drug: 'Atorvastatin 10mg', dosage: '1-0-0 at bedtime', duration: '30 days', doctor: 'Dr. Arun Raj', date: '12 Nov 2024', status: 'Active' },
    { id: 'RX-7712', drug: 'Metformin 500mg', dosage: '1-0-1 after meals', duration: '30 days', doctor: 'Dr. Lakshmi', date: '05 Nov 2024', status: 'Active' }
  ]);

  // Lab Tests & Reports
  const [labReports] = useState([
    { id: 'LAB-8810', name: 'Comprehensive Lipid Profile', date: '12 Nov 2024', lab: 'Dr. Lal PathLabs', status: 'Completed', results: 'Total Cholesterol: 185 mg/dL (Normal), Triglycerides: 140 mg/dL' },
    { id: 'LAB-8799', name: 'Fasting Blood Glucose & HbA1c', date: '10 Nov 2024', lab: 'Thyrocare Technologies', status: 'Completed', results: 'FBS: 98 mg/dL (Normal), HbA1c: 5.6% (Normal)' },
    { id: 'LAB-8650', name: 'Complete Blood Count (CBC) with ESR', date: '28 Oct 2024', lab: 'Apollo Diagnostics', status: 'Completed', results: 'Hemoglobin: 14.2 g/dL, Platelets: 240,000 /mcL' }
  ]);

  const languages = [
    { code: 'EN', name: 'English' },
    { code: 'Tamil', name: 'Tamil (தமிழ்)' },
    { code: 'Hindi', name: 'Hindi (हिन्दी)' },
    { code: 'Telugu', name: 'Telugu (తెలుగు)' },
    { code: 'Malayalam', name: 'Malayalam (മലയാളം)' },
    { code: 'Kannada', name: 'Kannada (ಕನ್ನಡ)' },
  ];

  const navMenuItems = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Appointments', label: 'Appointments', icon: Calendar },
    { id: 'Find Doctor', label: 'Find Doctor', icon: Stethoscope },
    { id: 'My Prescriptions', label: 'My Prescriptions', icon: FileText },
    { id: 'Health Records', label: 'Health Records', icon: FileSpreadsheet },
    { id: 'Profile', label: 'My Profile', icon: User },
  ];

  const specialities = [
    { title: 'General Medicine', local: 'பொது மருத்துவம்', count: '32 மருத்துவர்கள்', icon: Stethoscope, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: 'Cardiologist', local: 'இருதயவியல்', count: '24 மருத்துவர்கள்', icon: HeartPulse, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: 'Dermatologist', local: 'தோல் மருத்துவர்', count: '18 மருத்துவர்கள்', icon: Sparkles, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: 'Pediatrician', local: 'குழந்தை மருத்துவர்', count: '15 மருத்துவர்கள்', icon: Baby, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
  ];

  // Appointment filter counts
  const appointmentCounts = useMemo(() => ({
    all: appointments.length,
    upcoming: appointments.filter(a => ['confirmed', 'in_progress', 'pending_payment'].includes(a.status)).length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
  }), [appointments]);

  const filteredAppointments = useMemo(() => {
    if (appointmentsFilter === 'upcoming') {
      return appointments.filter(a => ['confirmed', 'in_progress', 'pending_payment'].includes(a.status));
    }
    if (appointmentsFilter === 'completed' || appointmentsFilter === 'cancelled') {
      return appointments.filter(a => a.status === appointmentsFilter);
    }
    return appointments;
  }, [appointments, appointmentsFilter]);

  const handleConfirmPayment = () => {
    setPaymentSuccess(true);
    const newApt = {
      id: `APT-${Date.now()}`,
      doctor: {
        user: { full_name: selectedDoctor.name },
        speciality: { name: selectedDoctor.speciality }
      },
      appointment_date: bookingDate,
      start_time: selectedSlot.start,
      end_time: selectedSlot.end,
      status: 'confirmed',
      fee: selectedDoctor.fee
    };

    const updated = [newApt, ...appointments];
    setAppointments(updated);
    try {
      localStorage.setItem('telemed_demo_appointments', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    setTimeout(() => {
      setPaymentSuccess(false);
      setShowPaymentModal(false);
      setActiveNav('Appointments');
    }, 1500);
  };

  const handleSignOut = () => {
    if (onLogout) onLogout();
    else {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-none antialiased">
      {/* ─────────────────────────────────────────────────────────────
          TOP HEADER matching exact screenshot
      ───────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        {/* Brand & Portal Title */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveNav('Dashboard')}>
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-md">
            <Activity className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-black text-teal-800 tracking-tight">TeleMedCare</span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
              PATIENT
            </span>
          </div>
        </div>

        {/* Right Controls: Search, Notifications, Language, Profile */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setActiveNav('Find Doctor')}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title="Search doctors"
          >
            <Search className="w-5 h-5" />
          </button>
          
          <button className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors relative" title="Notifications">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500"></span>
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setLangDropdown(!langDropdown)}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-all shadow-xs"
            >
              <Globe className="w-3.5 h-3.5 text-teal-600" />
              <span>{currentLang}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 ml-1" />
            </button>

            {langDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Select Language
                </div>
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setCurrentLang(l.code);
                      setLangDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-medium flex items-center justify-between hover:bg-teal-50 ${
                      currentLang === l.code ? 'text-teal-700 font-bold bg-teal-50/60' : 'text-slate-700'
                    }`}
                  >
                    <span>{l.name}</span>
                    {currentLang === l.code && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Profile Card */}
          <div 
            onClick={() => setActiveNav('Profile')}
            className="flex items-center space-x-3 pl-2 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
            title="View Patient Profile"
          >
            <div className="w-9 h-9 rounded-full bg-teal-100 border-2 border-teal-500 flex items-center justify-center text-teal-800 font-bold text-xs shadow-xs">
              {patientInitials[0] || 'P'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">{patientName}</p>
              <p className="text-[10px] text-teal-700 font-medium">Patient</p>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Live
            </span>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          BODY: DARK TEAL SIDEBAR + MAIN CONTENT AREA
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-[calc(100vh-65px)]">
        {/* Left Dark Teal Sidebar matching screenshot */}
        <aside className="w-64 bg-teal-900 text-teal-100 flex flex-col justify-between min-h-[calc(100vh-65px)] p-4 shadow-xl flex-shrink-0">
          <div className="space-y-6">
            {/* Top User Card */}
            <div 
              onClick={() => setActiveNav('Profile')}
              className="bg-teal-800/80 rounded-2xl p-3 flex items-center space-x-3 border border-teal-700/50 cursor-pointer hover:bg-teal-800 transition-colors"
              title="View & Edit Profile"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
                {patientInitials}
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold text-white truncate">{patientName}</h4>
                <p className="text-[10px] text-teal-300 font-medium">ID: {patientId}</p>
              </div>
            </div>

            {/* Menu Header */}
            <div className="px-2">
              <p className="text-[10px] uppercase font-bold text-teal-300 tracking-wider">Navigation Menu</p>
            </div>

            {/* Nav Menu Items */}
            <nav className="space-y-1">
              {navMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-md font-bold'
                        : 'text-teal-200 hover:bg-teal-800/60 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom TeleCare Plus Card & Sign Out */}
          <div className="space-y-4 pt-6 border-t border-teal-800">
            <div className="bg-gradient-to-br from-teal-700 to-teal-800 rounded-2xl p-3.5 border border-teal-600/50 shadow-md">
              <div className="flex items-center space-x-2 text-white">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold">TeleCare Plus</span>
              </div>
              <p className="text-[11px] text-teal-200 mt-1">Upgrade for 24/7 care</p>
              <button 
                onClick={() => alert('TeleCare Plus membership is active for your account!')}
                className="mt-2 w-full py-1.5 bg-white text-teal-900 rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm"
              >
                Upgrade
              </button>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-teal-950/60 hover:bg-red-900/50 text-teal-300 hover:text-red-200 text-xs font-bold transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out / வெளியேறு</span>
            </button>
          </div>
        </aside>

        {/* ─────────────────────────────────────────────────────────────
            MAIN CONTENT AREA
        ───────────────────────────────────────────────────────────── */}
        <main className="flex-1 bg-slate-50 p-6 lg:p-8 space-y-6 max-w-7xl mx-auto overflow-y-auto">

          {/* ══════════════════════════════════════════════════════════
              1. APPOINTMENTS TAB (EXACT MATCH TO USER SCREENSHOT)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Appointments' && (
            <div className="space-y-6">
              {/* Header Title with Subtitle and CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 block mb-1">
                    YOUR CARE SCHEDULE
                  </span>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Appointments</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review upcoming visits and keep track of your consultation history.
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav('Find Doctor')}
                  className="inline-flex items-center justify-center px-5 py-2.5 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
                >
                  Book a consultation
                </button>
              </div>

              {/* Filter Pills Bar */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-2 shadow-xs">
                <div className="flex gap-2 overflow-x-auto">
                  {[
                    { id: 'all', label: 'All appointments', count: appointmentCounts.all },
                    { id: 'upcoming', label: 'Upcoming', count: appointmentCounts.upcoming },
                    { id: 'completed', label: 'Completed', count: appointmentCounts.completed },
                    { id: 'cancelled', label: 'Cancelled', count: appointmentCounts.cancelled },
                  ].map((filter) => {
                    const isActive = appointmentsFilter === filter.id;
                    return (
                      <button
                        key={filter.id}
                        onClick={() => setAppointmentsFilter(filter.id)}
                        className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                          isActive
                            ? 'bg-teal-50 text-teal-800 font-bold border border-teal-200'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                      >
                        <span>{filter.label}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${
                          isActive ? 'bg-white text-teal-800 font-bold' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {filter.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Appointments List or Empty State */}
              {filteredAppointments.length === 0 ? (
                /* Empty state matching the screenshot */
                <div className="bg-white rounded-3xl border border-slate-200/80 p-12 sm:p-16 text-center shadow-xs min-h-[380px] flex flex-col items-center justify-center space-y-3">
                  <Calendar className="mx-auto h-14 w-14 text-slate-300 stroke-1" />
                  <h2 className="text-base font-bold text-slate-800 mt-2">
                    {appointmentsFilter === 'upcoming'
                      ? 'No upcoming appointments'
                      : `No ${appointmentsFilter} appointments`}
                  </h2>
                  <p className="text-xs text-slate-500 max-w-sm">
                    {appointmentsFilter === 'upcoming'
                      ? 'Find a verified doctor and choose a time that works for you.'
                      : 'Your consultation history for this filter will appear here.'}
                  </p>
                  {appointmentsFilter === 'upcoming' && (
                    <button
                      onClick={() => setActiveNav('Find Doctor')}
                      className="mt-3 px-5 py-2.5 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      Find a doctor
                    </button>
                  )}
                </div>
              ) : (
                /* Scheduled Appointments Cards */
                <div className="space-y-4">
                  {filteredAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:border-teal-300 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-base font-bold text-slate-900">
                            {apt.doctor?.user?.full_name || 'Dr. Rajesh Sharma'}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {apt.status || 'Confirmed'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-teal-700">
                          {apt.doctor?.speciality?.name || 'General Medicine'}
                        </p>
                        <div className="flex items-center space-x-4 text-xs text-slate-500">
                          <span className="flex items-center space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{apt.appointment_date || bookingDate}</span>
                          </span>
                          <span className="flex items-center space-x-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{apt.start_time} - {apt.end_time || '12:30'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => navigate(`/consultation/${apt.id}`)}
                          className="px-4 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm transition-all"
                        >
                          <Video className="w-4 h-4" />
                          <span>Join Video Visit</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              2. DASHBOARD TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Dashboard' && (
            <div className="space-y-6">
              {/* Greeting Header */}
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  Good Morning, {patientName}! /
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Here's your health overview for today
                </p>
              </div>

              {/* Banner: Upcoming Appointment with Quick Video Join Button */}
              {appointments.length > 0 ? (
                <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                  <div className="flex items-center space-x-5 z-10">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-2xl font-bold flex-shrink-0">
                      R
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-white/10 text-teal-200 text-[10px] font-bold uppercase tracking-wider">
                        <span>Upcoming Appointment / அடுத்த சந்திப்பு</span>
                      </div>
                      <h3 className="text-base font-bold">{appointments[0].doctor?.user?.full_name || 'Dr. Rajesh Sharma'}</h3>
                      <p className="text-xs text-teal-200">
                        {appointments[0].doctor?.speciality?.name || 'General Medicine'} • {appointments[0].appointment_date} at {appointments[0].start_time}
                      </p>
                      <p className="text-[11px] text-teal-300">
                        Online Consultation • 30 mins session
                      </p>
                    </div>
                  </div>

                  <div className="z-10 flex flex-col items-center sm:items-end w-full md:w-auto">
                    <button
                      onClick={() => navigate(`/consultation/${appointments[0].id}`)}
                      className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-teal-50 text-teal-900 font-bold text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center space-x-2"
                    >
                      <Video className="w-4 h-4 text-teal-700 stroke-[2.5]" />
                      <span>Join Video Call / வீடியோபேசியில் சேர்</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold">Dr. Rajesh Sharma • General Medicine / பொது மருத்துவர்</h3>
                    <p className="text-xs text-teal-200">Book your next consultation with India's top verified specialists.</p>
                    <p className="text-[11px] text-teal-300">Available slots open today for online teleconsultation.</p>
                  </div>
                  <button
                    onClick={() => setActiveNav('Find Doctor')}
                    className="px-6 py-3 bg-white text-teal-900 font-bold text-xs rounded-2xl shadow-md hover:bg-teal-50 transition-all flex items-center space-x-2 flex-shrink-0"
                  >
                    <Stethoscope className="w-4 h-4 text-teal-700" />
                    <span>Find a Doctor</span>
                  </button>
                </div>
              )}

              {/* Vitals Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs text-center text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Blood Pressure / ரத்த அழுத்தம்</span>
                  <p className="text-base font-black text-slate-800 mt-1">120/80 <span className="text-[10px] font-normal text-slate-500">mmHg</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">Normal / இயல்பானது</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Blood Sugar / சர்க்கரை</span>
                  <p className="text-base font-black text-slate-800 mt-1">98 <span className="text-[10px] font-normal text-slate-500">mg/dL</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">Normal / இயல்பானது</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Heart Rate / இதயத் துடிப்பு</span>
                  <p className="text-base font-black text-slate-800 mt-1">76 <span className="text-[10px] font-normal text-slate-500">bpm</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">Normal / இயல்பானது</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">SpO2 / ஆக்சிஜன்</span>
                  <p className="text-base font-black text-slate-800 mt-1">98% <span className="text-[10px] font-normal text-slate-500">SpO2</span></p>
                  <span className="text-[10px] font-semibold text-teal-600">Normal / இயல்பானது</span>
                </div>
              </div>

              {/* Find Doctor by Speciality */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                    Find Doctor by Speciality / சிறப்புத் துறை வாரியாக மருத்துவரை தேடு
                  </h2>
                  <button 
                    onClick={() => setActiveNav('Find Doctor')}
                    className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center space-x-1"
                  >
                    <span>View All Doctors</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {specialities.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={idx}
                        onClick={() => setActiveNav('Find Doctor')}
                        className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center space-y-1.5 group"
                      >
                        <div className={`w-11 h-11 rounded-2xl ${item.color} flex items-center justify-center border group-hover:scale-105 transition-transform`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">{item.title}</span>
                        <span className="text-[11px] text-teal-800 font-medium block leading-tight">{item.local}</span>
                        <span className="text-[10px] text-slate-400 block">{item.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Grid: My Prescriptions & Health Records Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Prescriptions Card */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                      <Pill className="w-4 h-4 text-teal-600" />
                      <span>My Prescriptions / என் மருந்து சீட்டுகள்</span>
                    </h3>
                    <button
                      onClick={() => setActiveNav('My Prescriptions')}
                      className="text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  <div className="space-y-3">
                    {prescriptions.map((rx) => (
                      <div key={rx.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{rx.drug} - {rx.dosage}</p>
                          <p className="text-[10px] text-slate-500">Prescribed by {rx.doctor} • {rx.date}</p>
                        </div>
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                          {rx.status} / செயலில்
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Health Records Card */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                      <FileSpreadsheet className="w-4 h-4 text-teal-600" />
                      <span>Health Records / உடல்நல பதிவுகள்</span>
                    </h3>
                    <button
                      onClick={() => setActiveNav('Health Records')}
                      className="text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  <div className="space-y-3">
                    {labReports.map((report) => (
                      <div key={report.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{report.name}</p>
                          <p className="text-[10px] text-slate-500">{report.lab} • {report.date}</p>
                        </div>
                        <span className="text-[10px] font-bold text-teal-700">Completed</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              3. FIND DOCTOR TAB (Choose Patient Available Date & Time)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Find Doctor' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                    Find & Book a Specialist
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select your preferred consultation date and available time slot
                  </p>
                </div>
              </div>

              {/* Main 2-Column: Doctor Cards & Slot Picker */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Doctor Cards */}
                <div className="lg:col-span-2 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Available Verified Specialists ({doctorsList.length})
                  </h3>

                  {doctorsList.map((doc) => {
                    const isSelected = selectedDoctor.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => setSelectedDoctor(doc)}
                        className={`p-5 rounded-3xl border transition-all cursor-pointer bg-white ${
                          isSelected
                            ? 'border-teal-500 ring-2 ring-teal-500/20 shadow-md'
                            : 'border-slate-200/80 hover:border-teal-200 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-800 font-bold text-base flex items-center justify-center border border-teal-200">
                              {doc.initial}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="text-sm font-bold text-slate-900">{doc.name}</h4>
                                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                              </div>
                              <p className="text-xs font-semibold text-teal-700">{doc.speciality}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{doc.qualifications}</p>
                              <p className="text-[10px] text-slate-400">{doc.council}</p>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-base font-black text-slate-900 block">₹{doc.fee}</span>
                            <span className="text-[11px] font-bold text-amber-500 flex items-center justify-end space-x-1">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{doc.rating}</span>
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-3">
                          "{doc.bio}"
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Right 1 Col: Time Slot & Date Picker (Patient Selects) */}
                <div className="space-y-4">
                  <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 sticky top-20">
                    <div className="border-b border-slate-100 pb-3">
                      <div className="flex items-center space-x-2 text-teal-800 font-bold text-xs">
                        <Calendar className="w-4 h-4" />
                        <span>Select Consultation Time</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">Booking with {selectedDoctor.name}</p>
                    </div>

                    {/* Date Picker */}
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Choose Date
                      </label>
                      <input
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>

                    {/* Available Time Slots */}
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                        Available Slots (30 Min)
                      </label>
                      <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                        {timeSlots.map((slot, i) => {
                          const isSlotSelected = selectedSlot.start === slot.start;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setSelectedSlot(slot)}
                              className={`p-2 rounded-xl text-xs font-bold transition-all text-center border ${
                                isSlotSelected
                                  ? 'bg-[#008170] text-white border-[#008170] shadow-sm'
                                  : 'bg-slate-50 hover:bg-teal-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {slot.start} - {slot.end}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Summary & Price */}
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500 font-medium">Consultation Fee:</span>
                        <span className="font-black text-slate-900 text-sm">₹{selectedDoctor.fee}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-400">
                        <span>Slot reservation held for:</span>
                        <span className="font-bold text-amber-600">5 Minutes</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowPaymentModal(true)}
                      className="w-full py-3 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-1"
                    >
                      <span>Hold Slot & Proceed to Pay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              4. MY PRESCRIPTIONS TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'My Prescriptions' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  My Prescriptions & Medicines
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Digitally signed clinical prescriptions from your consultations
                </p>
              </div>

              <div className="space-y-4">
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm">
                        <Pill className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{rx.drug}</h3>
                        <p className="text-xs text-slate-600 font-medium">{rx.dosage} • Duration: {rx.duration}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Prescribed by {rx.doctor} • Date: {rx.date} • ID: {rx.id}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        {rx.status}
                      </span>
                      <button
                        onClick={() => alert(`Downloading official PDF for ${rx.id}...`)}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Rx</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              5. HEALTH RECORDS TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Health Records' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  Health Records & Diagnostic Reports
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified pathology and radiology lab reports
                </p>
              </div>

              <div className="space-y-4">
                {labReports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{report.name}</h3>
                          <p className="text-[11px] text-slate-500">{report.lab} • {report.date} • ID: {report.id}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {report.status}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 font-medium">
                      {report.results}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              6. PATIENT PROFILE TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Profile' && (
            <div className="space-y-6 max-w-4xl">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                    <User className="w-6 h-6 text-teal-700" />
                    <span>Patient Profile & Health Identity</span>
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage your personal details, emergency contacts, and digital health records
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

              {profileSaved && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Your patient profile has been updated successfully!</span>
                </div>
              )}

              {/* Profile Card Banner */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-5">
                <div className="w-20 h-20 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-teal-500 flex-shrink-0">
                  {patientInitials}
                </div>
                <div className="space-y-1.5 text-center sm:text-left flex-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{patientProfile.name}</h2>
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                      Verified Patient
                    </span>
                    <span className="px-2.5 py-0.5 bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold rounded-full">
                      ABHA Linked
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Patient ID: <span className="font-semibold text-slate-700">{patientId}</span> • Gender: <span className="font-semibold text-slate-700">{patientProfile.gender}</span> • Blood Group: <span className="font-bold text-teal-800">{patientProfile.bloodGroup}</span>
                  </p>
                  <p className="text-[11px] text-teal-700 font-medium">
                    Ayushman Bharat Health Account (ABHA): {patientProfile.abhaId}
                  </p>
                </div>
              </div>

              {/* Profile Form */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  setProfileSaved(true);
                  setTimeout(() => setProfileSaved(false), 3000);
                }}
                className="space-y-5"
              >
                {/* 1. Personal Information */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <User className="w-4 h-4 text-teal-600" />
                    <span>Personal Information</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Full Legal Name</label>
                      <input
                        type="text"
                        required
                        value={patientProfile.name}
                        onChange={(e) => setPatientProfile({ ...patientProfile, name: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={patientProfile.email}
                        onChange={(e) => setPatientProfile({ ...patientProfile, email: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Mobile Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={patientProfile.phone}
                        onChange={(e) => setPatientProfile({ ...patientProfile, phone: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={patientProfile.dob}
                        onChange={(e) => setPatientProfile({ ...patientProfile, dob: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Medical & Health Identifiers */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-teal-600" />
                    <span>Medical & Clinical Details</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Blood Group</label>
                      <select
                        value={patientProfile.bloodGroup}
                        onChange={(e) => setPatientProfile({ ...patientProfile, bloodGroup: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      >
                        <option value="A+">A Positive (A+)</option>
                        <option value="A-">A Negative (A-)</option>
                        <option value="B+">B Positive (B+)</option>
                        <option value="B-">B Negative (B-)</option>
                        <option value="O+">O Positive (O+)</option>
                        <option value="O-">O Negative (O-)</option>
                        <option value="AB+">AB Positive (AB+)</option>
                        <option value="AB-">AB Negative (AB-)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Gender</label>
                      <select
                        value={patientProfile.gender}
                        onChange={(e) => setPatientProfile({ ...patientProfile, gender: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      >
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">ABHA Health ID</label>
                      <input
                        type="text"
                        value={patientProfile.abhaId}
                        onChange={(e) => setPatientProfile({ ...patientProfile, abhaId: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Known Drug / Food Allergies</label>
                    <input
                      type="text"
                      value={patientProfile.allergies}
                      onChange={(e) => setPatientProfile({ ...patientProfile, allergies: e.target.value })}
                      placeholder="e.g. Penicillin, Pollen, Peanuts..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                  </div>
                </div>

                {/* 3. Emergency Contact & Address */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-teal-600" />
                    <span>Emergency Contact & Address</span>
                  </h3>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Emergency Contact Person & Phone</label>
                    <input
                      type="text"
                      value={patientProfile.emergencyContact}
                      onChange={(e) => setPatientProfile({ ...patientProfile, emergencyContact: e.target.value })}
                      placeholder="e.g. Ramesh Kannan (Brother) - +91 98765 11223"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Residential Address</label>
                    <textarea
                      rows={2}
                      value={patientProfile.address}
                      onChange={(e) => setPatientProfile({ ...patientProfile, address: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveNav('Dashboard')}
                    className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Profile Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}

        </main>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          PAYMENT MODAL (Exact match to screenshot 4)
      ───────────────────────────────────────────────────────────── */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-[#0b1f33] text-white p-6 relative">
              <span className="text-[10px] font-bold text-teal-300 uppercase tracking-widest block">
                SECURE PAYMENT GATEWAY
              </span>
              <h3 className="text-lg font-black mt-1">Confirm & Pay Consultation Fee</h3>
              <div className="absolute top-6 right-6 w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              <div className="space-y-2 text-xs border-b border-slate-100 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Consulting Specialist:</span>
                  <span className="font-bold text-slate-900">{selectedDoctor.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Speciality:</span>
                  <span className="font-semibold text-slate-700">{selectedDoctor.speciality}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Date & Time:</span>
                  <span className="font-bold text-teal-800">{bookingDate} at {selectedSlot.start} - {selectedSlot.end}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-xs font-bold text-slate-900">Total Amount Payable:</span>
                  <span className="text-2xl font-black text-teal-800">₹{selectedDoctor.fee}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Select Payment Method
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div 
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      paymentMethod === 'upi' ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'upi' ? 'border-teal-600' : 'border-slate-300'
                      }`}>
                        {paymentMethod === 'upi' && <div className="w-1.5 h-1.5 bg-teal-600 rounded-full" />}
                      </div>
                      <span className="font-bold text-xs text-slate-900">UPI / QR Code</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-1 pl-5">GPay, PhonePe, Paytm</span>
                  </div>

                  <div 
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      paymentMethod === 'card' ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'card' ? 'border-teal-600' : 'border-slate-300'
                      }`}>
                        {paymentMethod === 'card' && <div className="w-1.5 h-1.5 bg-teal-600 rounded-full" />}
                      </div>
                      <span className="font-bold text-xs text-slate-900">Credit / Debit Card</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-1 pl-5">Visa, Mastercard</span>
                  </div>
                </div>
              </div>

              {paymentSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Payment confirmed! Your appointment has been scheduled.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-2xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  className="flex-2 py-3 bg-[#008198] hover:bg-[#006e82] text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-1.5"
                >
                  <span>Pay ₹{selectedDoctor.fee} & Confirm Appointment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientExactDashboard;
