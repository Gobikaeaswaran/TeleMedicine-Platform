import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import api from '../../services/api';
import AIChatbot from '../../components/AIChatbot';
import NotificationBell from '../../components/NotificationBell';
import NotificationsCenter, { pushDemoAppointmentNotification } from '../../components/NotificationsCenter';
import HospitalReportsSection from '../../components/HospitalReportsSection';
import CMCHISCardSection from '../../components/CMCHISCardSection';
import AadhaarCardSection from '../../components/AadhaarCardSection';
import LanguageSelector from '../../components/LanguageSelector';
import PaymentGatewayPanel from '../../components/PaymentGatewayPanel';
import { downloadPrescriptionPdf } from '../../utils/pdfDownload';
import {
  buildClinicalContextBrief,
  computeBmi,
  fetchHospitalRecords,
  fetchPatientAadhaarCard,
  fetchPatientClinicalProfile,
  fetchPatientCmchisCard,
  readImageAsCompressedDataUrl,
  savePatientClinicalProfile,
} from '../../utils/patientRecordsStore';
import {
  Calendar, Video, Clock, Search, Stethoscope, Sparkles,
  Baby, HeartPulse, Pill, ArrowRight, CheckCircle2, ChevronDown,
  Globe, Activity, LayoutDashboard, FileText, FileSpreadsheet,
  LogOut, Check, User, ShieldCheck, Mail, Download, Star, Bot,
  AlertTriangle, Edit3, Heart, Phone, Building2, GraduationCap, X, MapPin, Shield, Droplets, FileCheck2,
  Bell, RefreshCw, XCircle, Camera, Trash2
} from 'lucide-react';

const PatientExactDashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, logout } = useAuth();
  const { currentLang, t } = useLanguage();
  
  // Navigation State - synced with location if available
  const [activeNav, setActiveNav] = useState(() => {
    if (location.state?.section === 'Profile') return 'Profile';
    if (location.pathname.includes('/appointments')) return 'Appointments';
    if (location.pathname.includes('/find-doctors')) return 'Find Doctor';
    if (location.pathname.includes('/prescriptions')) return 'My Prescriptions';
    if (location.pathname.includes('/records')) return 'Health Records';
    return 'Dashboard';
  });

  useEffect(() => {
    if (location.state?.section === 'Profile') setActiveNav('Profile');
  }, [location.key, location.state]);

  const [appointmentsFilter, setAppointmentsFilter] = useState('upcoming');
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [specialityFilter, setSpecialityFilter] = useState('');

  // Interactive Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [appointmentNotice, setAppointmentNotice] = useState('');
  const [rescheduleModalApt, setRescheduleModalApt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState({ start: '12:00', end: '12:30' });

  const patientName = user?.fullName || 'Priya Kannan';
  const patientEmail = user?.email || 'patient@telemed.com';
  const patientInitials = patientName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'PK';
  const patientId = user?.id ? `PAT-${user.id.substring(0, 6).toUpperCase()}` : 'PAT-PAT_28';

  // Real-time Patient Clinical Profile, CMCHIS Card, Aadhaar Card & Previous Hospital Reports
  const [clinicalProfile, setClinicalProfile] = useState({});
  const [hospitalRecords, setHospitalRecords] = useState([]);
  const [cmchisCard, setCmchisCard] = useState(null);
  const [aadhaarCard, setAadhaarCard] = useState(null);
  const [editingClinical, setEditingClinical] = useState(false);
  const [clinicalDraft, setClinicalDraft] = useState({});
  const [clinicalSavedMsg, setClinicalSavedMsg] = useState('');

  const refreshPatientClinicalData = useCallback(async () => {
    const [prof, recs, insCard] = await Promise.all([
      fetchPatientClinicalProfile(user?.id, token),
      fetchHospitalRecords(user?.id, token),
      fetchPatientCmchisCard(user?.id, token, patientName),
    ]);
    setClinicalProfile(prof);
    setClinicalDraft(prof);
    setHospitalRecords(recs);
    setCmchisCard(insCard);
    setAadhaarCard(fetchPatientAadhaarCard(user?.id));
  }, [user?.id, token, patientName]);

  const handlePatientPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const photoDataUrl = await readImageAsCompressedDataUrl(file, 500, 0.85);
      const updatedProfile = await savePatientClinicalProfile(user?.id, token, {
        ...clinicalProfile,
        profile_photo_url: photoDataUrl,
      });
      setClinicalProfile(updatedProfile);
      setClinicalDraft(updatedProfile);
      setClinicalSavedMsg('Patient profile photo uploaded and saved!');
      window.setTimeout(() => setClinicalSavedMsg(''), 3000);
    } catch {
      setClinicalSavedMsg('Could not upload image. Please choose a valid image file under 5 MB.');
    }
    e.target.value = '';
  };

  const handleRemovePatientPhoto = async () => {
    const updatedProfile = await savePatientClinicalProfile(user?.id, token, {
      ...clinicalProfile,
      profile_photo_url: '',
    });
    setClinicalProfile(updatedProfile);
    setClinicalDraft(updatedProfile);
    setClinicalSavedMsg('Profile photo removed.');
    window.setTimeout(() => setClinicalSavedMsg(''), 3000);
  };

  useEffect(() => {
    refreshPatientClinicalData();
    const onUpdated = () => refreshPatientClinicalData();
    window.addEventListener('telemed_patient_data_updated', onUpdated);
    return () => window.removeEventListener('telemed_patient_data_updated', onUpdated);
  }, [refreshPatientClinicalData]);

  const patientBmi = useMemo(
    () => computeBmi(clinicalProfile.height_cm, clinicalProfile.weight_kg),
    [clinicalProfile.height_cm, clinicalProfile.weight_kg]
  );

  const clinicalBriefForDoctor = useMemo(
    () => buildClinicalContextBrief(clinicalProfile, hospitalRecords),
    [clinicalProfile, hospitalRecords]
  );

  // Demo Appointments State
  const [appointments, setAppointments] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Doctor Booking State (null initially so all doctors show first before Select Consultation)
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [consultMode, setConsultMode] = useState('Video');
  const [visitNote, setVisitNote] = useState('');

  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
  });
  const [selectedSlot, setSelectedSlot] = useState({ start: '12:00', end: '12:30' });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [doctorProfileModal, setDoctorProfileModal] = useState(null);

  const initialDemoDoctors = [
    {
      id: 'doc-01',
      initial: 'R',
      name: 'Dr. Rajesh Sharma',
      speciality: 'General Medicine',
      subSpeciality: 'Diabetology & Preventive Care',
      qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi) • 14 yrs exp',
      council: 'Council: Delhi Medical Council (DMC-24819)',
      bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.',
      fee: 400,
      freeFollowUpDays: 7,
      rating: 5.0,
      reviewCount: 248,
      consultations: 1420,
      languages: ['English', 'Hindi', 'Punjabi'],
      hospital: 'Apollo Indraprastha Hospital, New Delhi',
      education: ['MD (Internal Medicine) — AIIMS New Delhi', 'MBBS — MAMC Delhi'],
      conditionsTreated: ['Type 2 Diabetes', 'Hypertension', 'Thyroid Disorders', 'Viral Fever', 'Lipid Care'],
    },
    {
      id: 'doc-02',
      initial: 'A',
      name: 'Dr. Ananya Iyer',
      speciality: 'Dermatology',
      subSpeciality: 'Clinical & Pediatric Dermatology',
      qualifications: 'MBBS, DVD, MD (Dermatology) • 10 yrs exp',
      council: 'Council: Tamil Nadu Medical Council (TMC-78902)',
      bio: 'Cosmetologist and Dermatologist with extensive experience in pediatric dermatology, acne, and allergy care.',
      fee: 699,
      freeFollowUpDays: 7,
      rating: 4.9,
      reviewCount: 184,
      consultations: 980,
      languages: ['English', 'Tamil', 'Hindi'],
      hospital: 'Apollo Specialty Hospital, Chennai',
      education: ['MD (Dermatology) — Madras Medical College', 'MBBS — Stanley Medical College'],
      conditionsTreated: ['Eczema & Rashes', 'Acne Care', 'Skin Allergies', 'Hair Fall', 'Fungal Infections'],
    },
    {
      id: 'doc-03',
      initial: 'V',
      name: 'Dr. Vikram Sethi',
      speciality: 'Cardiology',
      subSpeciality: 'Preventive & Interventional Cardiology',
      qualifications: 'MBBS, MD, DM (Cardiology - PGIMER) • 16 yrs exp',
      council: 'Council: Maharashtra Medical Council (MMC-62410)',
      bio: 'Senior Cardiologist experienced in hypertension, ECG/Echo evaluation, arrhythmia management, and lipid control.',
      fee: 800,
      freeFollowUpDays: 7,
      rating: 4.9,
      reviewCount: 312,
      consultations: 1850,
      languages: ['English', 'Hindi', 'Marathi'],
      hospital: 'Kokilaben Dhirubhai Ambani Hospital, Mumbai',
      education: ['DM (Cardiology) — PGIMER Chandigarh', 'MBBS — KEM Hospital Mumbai'],
      conditionsTreated: ['Hypertension', 'Chest Pain Evaluation', 'Arrhythmia', 'High Cholesterol', 'Post-CABG Care'],
    },
    {
      id: 'doc-04',
      initial: 'M',
      name: 'Dr. Meera Nair',
      speciality: 'Pediatrics',
      subSpeciality: 'Child Growth & Immunization',
      qualifications: 'MBBS, MD (Pediatrics) • 9 yrs exp',
      council: 'Council: Kerala Medical Council (KMC-51209)',
      bio: 'Pediatrician dedicated to infant nutrition, childhood infections, asthma management, and immunization counseling.',
      fee: 550,
      freeFollowUpDays: 7,
      rating: 4.8,
      reviewCount: 146,
      consultations: 860,
      languages: ['English', 'Malayalam', 'Tamil'],
      hospital: 'Aster Medcity, Kochi',
      education: ['MD (Pediatrics) — Govt Medical College Thiruvananthapuram', 'MBBS — Calicut Medical College'],
      conditionsTreated: ['Childhood Fever', 'Pediatric Nutrition', 'Allergies & Asthma', 'Vaccination Advice'],
    },
    {
      id: 'doc-05',
      initial: 'K',
      name: 'Dr. Karthik Subramanian',
      speciality: 'Orthopedics',
      subSpeciality: 'Joint Pain & Sports Medicine',
      qualifications: 'MBBS, MS (Orthopedics) • 12 yrs exp',
      council: 'Council: Tamil Nadu Medical Council (TMC-84519)',
      bio: 'Orthopedic consultant focusing on back pain, knee osteoarthritis, sports injuries, and ergonomic rehabilitation.',
      fee: 650,
      freeFollowUpDays: 7,
      rating: 4.8,
      reviewCount: 168,
      consultations: 1120,
      languages: ['English', 'Tamil', 'Telugu'],
      hospital: 'MIOT International, Chennai',
      education: ['MS (Orthopedics) — CMC Vellore', 'MBBS — JIPMER Puducherry'],
      conditionsTreated: ['Back & Neck Pain', 'Knee Osteoarthritis', 'Sports Sprains', 'Vitamin D Deficiency'],
    }
  ];

  const [doctorsList, setDoctorsList] = useState(initialDemoDoctors);

  const refreshAppointmentsAndDoctors = useCallback(async () => {
    if (!token || token.startsWith('demo_')) return;
    try {
      const [docsRes, aptsRes] = await Promise.all([
        api.get('/doctors/search').catch(() => null),
        api.get('/appointments/my-appointments').catch(() => null),
      ]);
      if (docsRes?.data && Array.isArray(docsRes.data) && docsRes.data.length > 0) {
        const mappedDocs = docsRes.data.map((d) => ({
          id: d.id,
          isBackend: true,
          initial: d.user?.full_name?.trim()?.[0] || 'D',
          name: d.user?.full_name || 'Verified Doctor',
          speciality: d.speciality?.name || 'General Medicine',
          subSpeciality: d.speciality?.description || 'Verified Specialist',
          qualifications: `${d.qualifications || 'Qualified Specialist'} • ${d.years_of_experience || 0} yrs exp`,
          council: `Council: ${d.license_council || 'Medical Council'} (${d.medical_license_number || ''})`,
          bio: d.bio || 'Available for teleconsultation and in-person visits.',
          fee: Number(d.consultation_fee) || 500,
          freeFollowUpDays: 7,
          rating: Number(d.rating) || 4.9,
          reviewCount: 120,
          consultations: 500,
          languages: (d.languages_spoken || 'English').split(',').map((l) => l.trim()).filter(Boolean),
          hospital: 'TeleMedCare Network Clinic',
          education: [d.qualifications || 'MD/MBBS'],
          conditionsTreated: [d.speciality?.name || 'Consultation'],
        }));
        setDoctorsList(mappedDocs);
      }
      if (aptsRes?.data && Array.isArray(aptsRes.data)) {
        setAppointments(aptsRes.data);
      }
    } catch {
      // Fallback to demo state cleanly
    }
  }, [token]);

  useEffect(() => {
    refreshAppointmentsAndDoctors();
  }, [refreshAppointmentsAndDoctors]);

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

  const navMenuItems = [
    { id: 'Dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'Appointments', label: t('appointments'), icon: Calendar },
    { id: 'Find Doctor', label: t('findDoctor'), icon: Stethoscope },
    { id: 'Notifications', label: t('notifications'), icon: Bell },
    { id: 'My Prescriptions', label: t('myPrescriptions'), icon: FileText },
    { id: 'Medical Reports', label: t('medicalReports'), icon: FileCheck2 },
    { id: 'Health Records', label: t('healthRecords'), icon: FileSpreadsheet },
    { id: 'Profile', label: t('myProfile'), icon: User },
  ];

  const specialities = [
    { title: t('specGeneralMedicine'), filterName: 'General Medicine', count: t('specDoctorsCount', { count: 32 }), icon: Stethoscope, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: t('specCardiology'), filterName: 'Cardiology', count: t('specDoctorsCount', { count: 24 }), icon: HeartPulse, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: t('specDermatology'), filterName: 'Dermatology', count: t('specDoctorsCount', { count: 18 }), icon: Sparkles, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
    { title: t('specPediatrics'), filterName: 'Pediatrics', count: t('specDoctorsCount', { count: 15 }), icon: Baby, color: 'bg-[#e0f5f6] text-teal-800 border-teal-200' },
  ];

  const visibleDoctors = useMemo(() => {
    const query = doctorSearch.trim().toLowerCase();
    return doctorsList.filter((doc) => {
      const matchesSpec = !specialityFilter || doc.speciality.toLowerCase().includes(specialityFilter.toLowerCase());
      const matchesQuery =
        !query ||
        doc.name.toLowerCase().includes(query) ||
        doc.speciality.toLowerCase().includes(query) ||
        (doc.conditionsTreated || []).some((c) => c.toLowerCase().includes(query));
      return matchesSpec && matchesQuery;
    });
  }, [specialityFilter, doctorSearch]);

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

  const handleConfirmPayment = async (paymentMeta = {}) => {
    if (!selectedDoctor) return;
    const modeSlug = consultMode === 'In-person' ? 'in_person' : consultMode.toLowerCase();
    const consultLabel = consultMode === 'In-person' ? 'In-person' : 'Online';

    if (token && !token.startsWith('demo_') && selectedDoctor.isBackend) {
      try {
        const lockRes = await api.post('/appointments/lock-slot', {
          doctor_id: selectedDoctor.id,
          appointment_date: bookingDate,
          start_time: selectedSlot.start,
          end_time: selectedSlot.end,
          consultation_mode: modeSlug,
          patient_notes: visitNote.trim() || null,
          ai_intake_summary: clinicalBriefForDoctor || null,
        });
        const lockedApt = lockRes.data;
        const orderRes = await api.post('/payments/create-order', { appointment_id: lockedApt.id });
        await api.post('/payments/verify', {
          appointment_id: lockedApt.id,
          razorpay_order_id: orderRes.data.order_id,
          razorpay_payment_id: paymentMeta.transactionId || `pay_${Date.now()}`,
          razorpay_signature: 'verified_mock_signature',
        });
        await refreshAppointmentsAndDoctors();
        window.dispatchEvent(new Event('telemed_notifications_updated'));
        return;
      } catch (err) {
        console.error('Backend booking error, falling back cleanly:', err);
      }
    }

    const newApt = {
      id: `APT-${Date.now()}`,
      doctor: {
        user: { full_name: selectedDoctor.name },
        speciality: { name: selectedDoctor.speciality }
      },
      appointment_date: bookingDate,
      start_time: selectedSlot.start,
      end_time: selectedSlot.end,
      consultation_mode: modeSlug,
      mode: consultMode,
      status: 'confirmed',
      fee: selectedDoctor.fee,
      receipt_id: paymentMeta.receiptId,
      transaction_id: paymentMeta.transactionId,
      payment_method: paymentMeta.methodLabel,
      ai_intake_summary: [visitNote.trim(), clinicalBriefForDoctor].filter(Boolean).join(' • ') || undefined,
    };

    const updated = [newApt, ...appointments];
    setAppointments(updated);
    try {
      localStorage.setItem('telemed_demo_appointments', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    const nowIso = new Date().toISOString();
    pushDemoAppointmentNotification('patient', {
      id: `notif-pat-${Date.now()}`,
      appointment_id: newApt.id,
      notification_type: 'appointment.confirmed',
      reminder_stage: 'booking_confirmation',
      channel: 'in_app',
      title: 'Appointment Confirmed',
      body: `Your ${consultLabel.toLowerCase()} appointment with ${selectedDoctor.name} is confirmed for ${bookingDate} at ${selectedSlot.start}. Receipt ${paymentMeta.receiptId || ''} issued.`,
      action_url: '/patient/appointments',
      status: 'sent',
      created_at: nowIso,
      channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
    });
    pushDemoAppointmentNotification('doctor', {
      id: `notif-doc-${Date.now() + 1}`,
      appointment_id: newApt.id,
      notification_type: 'appointment.booked',
      reminder_stage: 'booking_confirmation',
      channel: 'in_app',
      title: 'New Appointment Confirmed',
      body: `New ${consultLabel.toLowerCase()} appointment with ${patientName} on ${bookingDate} at ${selectedSlot.start}.`,
      action_url: '/doctor/dashboard',
      status: 'sent',
      created_at: nowIso,
      channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
    });
  };

  const handleOpenReschedule = (apt) => {
    setRescheduleModalApt(apt);
    setRescheduleDate(apt.appointment_date || bookingDate);
    setRescheduleSlot({
      start: apt.start_time || '12:00',
      end: apt.end_time || '12:30',
    });
  };

  const handleSubmitReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleModalApt) return;

    if (token && !token.startsWith('demo_') && !String(rescheduleModalApt.id).startsWith('APT-') && !String(rescheduleModalApt.id).startsWith('demo-')) {
      try {
        await api.patch(`/appointments/${rescheduleModalApt.id}/reschedule`, {
          appointment_date: rescheduleDate,
          start_time: rescheduleSlot.start,
          end_time: rescheduleSlot.end,
        });
        await refreshAppointmentsAndDoctors();
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch (err) {
        console.error('Failed to reschedule appointment:', err);
      }
    } else {
      const updated = appointments.map((a) =>
        a.id === rescheduleModalApt.id
          ? { ...a, appointment_date: rescheduleDate, start_time: rescheduleSlot.start, end_time: rescheduleSlot.end, status: 'confirmed' }
          : a
      );
      setAppointments(updated);
      try {
        localStorage.setItem('telemed_demo_appointments', JSON.stringify(updated));
      } catch {
        // Ignore
      }
      const docName = rescheduleModalApt.doctor?.user?.full_name || 'Your Doctor';
      const nowIso = new Date().toISOString();
      pushDemoAppointmentNotification('patient', {
        id: `notif-pat-resch-${Date.now()}`,
        appointment_id: rescheduleModalApt.id,
        notification_type: 'appointment.rescheduled',
        reminder_stage: 'rescheduled',
        channel: 'in_app',
        title: 'Appointment Rescheduled',
        body: `Your appointment with ${docName} was rescheduled to ${rescheduleDate} at ${rescheduleSlot.start}. Previous reminders were replaced with updated ones.`,
        action_url: '/patient/appointments',
        status: 'sent',
        created_at: nowIso,
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
      pushDemoAppointmentNotification('doctor', {
        id: `notif-doc-resch-${Date.now() + 1}`,
        appointment_id: rescheduleModalApt.id,
        notification_type: 'appointment.rescheduled',
        reminder_stage: 'rescheduled',
        channel: 'in_app',
        title: 'Patient Appointment Rescheduled',
        body: `${patientName} rescheduled the appointment to ${rescheduleDate} at ${rescheduleSlot.start}.`,
        action_url: '/doctor/dashboard',
        status: 'sent',
        created_at: nowIso,
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
    }

    setRescheduleModalApt(null);
    setAppointmentNotice(t('rescheduleSuccessMsg'));
    setTimeout(() => setAppointmentNotice(''), 4000);
  };

  const handleCancelPatientAppointment = async (apt) => {
    if (token && !token.startsWith('demo_') && !String(apt.id).startsWith('APT-') && !String(apt.id).startsWith('demo-')) {
      try {
        await api.patch(`/appointments/${apt.id}/cancel`);
        await refreshAppointmentsAndDoctors();
        window.dispatchEvent(new Event('telemed_notifications_updated'));
      } catch (err) {
        console.error('Failed to cancel appointment:', err);
      }
    } else {
      const updated = appointments.map((a) => (a.id === apt.id ? { ...a, status: 'cancelled' } : a));
      setAppointments(updated);
      try {
        localStorage.setItem('telemed_demo_appointments', JSON.stringify(updated));
      } catch {
        // Ignore
      }
      const docName = apt.doctor?.user?.full_name || 'Your Doctor';
      const nowIso = new Date().toISOString();
      pushDemoAppointmentNotification('patient', {
        id: `notif-pat-cancel-${Date.now()}`,
        appointment_id: apt.id,
        notification_type: 'appointment.cancelled',
        reminder_stage: 'cancelled',
        channel: 'in_app',
        title: 'Appointment Cancelled',
        body: `Your appointment with ${docName} on ${apt.appointment_date} at ${apt.start_time} has been cancelled. Pending reminders have been stopped.`,
        action_url: '/patient/appointments',
        status: 'sent',
        created_at: nowIso,
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
      pushDemoAppointmentNotification('doctor', {
        id: `notif-doc-cancel-${Date.now() + 1}`,
        appointment_id: apt.id,
        notification_type: 'appointment.cancelled',
        reminder_stage: 'cancelled',
        channel: 'in_app',
        title: 'Patient Appointment Cancelled',
        body: `${patientName} cancelled the appointment on ${apt.appointment_date} at ${apt.start_time}.`,
        action_url: '/doctor/dashboard',
        status: 'sent',
        created_at: nowIso,
        channels: { in_app: 'sent', email: 'sent', sms: 'sent' },
      });
    }

    setAppointmentNotice(t('cancelSuccessMsg'));
    setTimeout(() => setAppointmentNotice(''), 4000);
  };

  const handleChatbotNavigate = (tab, speciality = '') => {
    setSpecialityFilter(speciality);
    setSelectedDoctor(null);
    setActiveNav(tab);
  };

  const handleSelectProposedBooking = (proposal) => {
    if (!proposal) return;
    const match = doctorsList.find(
      (doc) =>
        doc.id === proposal.doctor_id ||
        doc.name.toLowerCase() === (proposal.doctor_name || '').toLowerCase()
    );
    if (match) {
      setSelectedDoctor(match);
    }
    if (proposal.date) setBookingDate(proposal.date);
    if (proposal.start_time && proposal.end_time) {
      setSelectedSlot({ start: proposal.start_time, end: proposal.end_time });
    }
    setSpecialityFilter('');
    setActiveNav('Find Doctor');
    setChatbotOpen(false);
  };

  const handleNotificationNavigate = (actionUrl) => {
    if (!actionUrl) return;
    if (actionUrl.includes('/appointments')) setActiveNav('Appointments');
    else if (actionUrl.includes('/find-doctors')) setActiveNav('Find Doctor');
    else if (actionUrl.includes('/notifications')) setActiveNav('Notifications');
    else if (actionUrl.includes('/prescriptions')) setActiveNav('My Prescriptions');
    else if (actionUrl.includes('/records')) setActiveNav('Health Records');
    else if (actionUrl.includes('/consultation/')) navigate(actionUrl);
  };

  const handleSignOut = () => {
    if (onLogout) onLogout();
    else {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col font-sans select-none antialiased">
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
              {t('patientRoleBadge')}
            </span>
          </div>
        </div>

        {/* Right Controls: Search, Notifications, Drag-and-Drop Language Selector, Profile */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          <button 
            onClick={() => setActiveNav('Find Doctor')}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title={t('searchDoctorsTooltip')}
            aria-label={t('searchDoctorsTooltip')}
          >
            <Search className="w-5 h-5" />
          </button>
          
          <NotificationBell
            role="patient"
            onActionNavigate={handleNotificationNavigate}
            onViewAll={() => setActiveNav('Notifications')}
          />

          {/* Drag-and-Drop Multilingual Language Selector */}
          <LanguageSelector />

          {/* Profile Card */}
          <div 
            onClick={() => setActiveNav('Profile')}
            className="flex items-center space-x-3 pl-2 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
            title={t('viewProfileTooltip')}
          >
            <div className="w-9 h-9 rounded-full bg-teal-100 border-2 border-teal-500 flex items-center justify-center text-teal-800 font-bold text-xs shadow-xs overflow-hidden">
              {clinicalProfile.profile_photo_url ? (
                <img src={clinicalProfile.profile_photo_url} alt={patientName} className="w-full h-full object-cover" />
              ) : (
                patientInitials[0] || 'P'
              )}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">{patientName}</p>
              <p className="text-[10px] text-teal-700 font-medium">{t('patientLabel')}</p>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              {t('liveStatus')}
            </span>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          BODY: DARK TEAL SIDEBAR + MAIN CONTENT AREA
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Dark Teal Sidebar */}
        <aside className="w-64 bg-teal-900 text-teal-100 flex flex-col justify-between h-full overflow-hidden p-4 shadow-xl flex-shrink-0">
          <div className="space-y-6">
            {/* Top User Card */}
            <div 
              onClick={() => setActiveNav('Profile')}
              className="bg-teal-800/80 rounded-2xl p-3 flex items-center space-x-3 border border-teal-700/50 cursor-pointer hover:bg-teal-800 transition-colors"
              title={t('viewProfileTooltip')}
            >
              <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center font-bold text-white text-sm shadow-md overflow-hidden flex-shrink-0">
                {clinicalProfile.profile_photo_url ? (
                  <img src={clinicalProfile.profile_photo_url} alt={patientName} className="w-full h-full object-cover" />
                ) : (
                  patientInitials
                )}
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold text-white truncate">{patientName}</h4>
                <p className="text-[10px] text-teal-300 font-medium">ID: {patientId}</p>
              </div>
            </div>

            {/* Menu Header */}
            <div className="px-2">
              <p className="text-[10px] uppercase font-bold text-teal-300 tracking-wider">{t('navigationMenu')}</p>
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

          {/* Bottom AI Health Assistant Card & Sign Out */}
          <div className="space-y-4 pt-6 border-t border-teal-800">
            <div className="bg-gradient-to-br from-teal-700 to-teal-800 rounded-2xl p-3.5 border border-teal-600/50 shadow-md">
              <div className="flex items-center space-x-2 text-white">
                <Bot className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold">{t('aiAssistantTitle')}</span>
              </div>
              <p className="text-[11px] text-teal-200 mt-1">{t('aiAssistantCardDesc')}</p>
              <button
                type="button"
                onClick={() => setChatbotOpen(true)}
                className="mt-2 w-full py-1.5 bg-white text-teal-900 rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm"
              >
                {t('openAiChat')}
              </button>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-teal-950/60 hover:bg-red-900/50 text-teal-300 hover:text-red-200 text-xs font-bold transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('signOut')}</span>
            </button>
          </div>
        </aside>

        {/* ─────────────────────────────────────────────────────────────
            MAIN CONTENT AREA
        ───────────────────────────────────────────────────────────── */}
        <main className="flex-1 min-h-0 bg-slate-50 p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">

          {/* ══════════════════════════════════════════════════════════
              1. APPOINTMENTS TAB (EXACT MATCH TO USER SCREENSHOT)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Appointments' && (
            <div className="space-y-6">
              {/* Header Title with Subtitle and CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 block mb-1">
                    {t('yourCareSchedule')}
                  </span>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">{t('appointments')}</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('appointmentsSubtitle')}
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav('Find Doctor')}
                  className="inline-flex items-center justify-center px-5 py-2.5 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
                >
                  {t('bookAConsultation')}
                </button>
              </div>

              {/* Filter Pills Bar */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-2 shadow-xs">
                <div className="flex gap-2 overflow-x-auto">
                  {[
                    { id: 'all', label: t('allAppointments'), count: appointmentCounts.all },
                    { id: 'upcoming', label: t('upcomingFilter'), count: appointmentCounts.upcoming },
                    { id: 'completed', label: t('completedFilter'), count: appointmentCounts.completed },
                    { id: 'cancelled', label: t('cancelledFilter'), count: appointmentCounts.cancelled },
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

              {appointmentNotice && (
                <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{appointmentNotice}</span>
                </div>
              )}

              {/* Appointments List or Empty State */}
              {filteredAppointments.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-12 sm:p-16 text-center shadow-xs min-h-[380px] flex flex-col items-center justify-center space-y-3">
                  <Calendar className="mx-auto h-14 w-14 text-slate-300 stroke-1" />
                  <h2 className="text-base font-bold text-slate-800 mt-2">
                    {appointmentsFilter === 'upcoming'
                      ? t('noUpcomingAppointments')
                      : t('noFilteredAppointments', { filter: t(`${appointmentsFilter}Filter`) || appointmentsFilter })}
                  </h2>
                  <p className="text-xs text-slate-500 max-w-sm">
                    {appointmentsFilter === 'upcoming'
                      ? t('noUpcomingDesc')
                      : t('noFilteredDesc')}
                  </p>
                  {appointmentsFilter === 'upcoming' && (
                    <button
                      onClick={() => setActiveNav('Find Doctor')}
                      className="mt-3 px-5 py-2.5 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      {t('findADoctor')}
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
                            {t((apt.status || 'confirmed').toLowerCase()) || apt.status || t('confirmed')}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-teal-700">
                          {apt.doctor?.speciality?.name || t('specGeneralMedicine')}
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

                      <div className="flex flex-wrap items-center gap-2">
                        {['confirmed', 'in_progress', 'rescheduled'].includes((apt.status || 'confirmed').toLowerCase()) && (
                          <button
                            onClick={() => navigate(`/consultation/${apt.id}`)}
                            className="px-4 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-sm transition-all"
                          >
                            <Video className="w-4 h-4" />
                            <span>{t('joinVideoVisit')}</span>
                          </button>
                        )}
                        {['confirmed', 'pending_payment', 'rescheduled'].includes((apt.status || 'confirmed').toLowerCase()) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenReschedule(apt)}
                              className="px-3.5 py-2.5 bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{t('rescheduleBtn')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelPatientAppointment(apt)}
                              className="px-3.5 py-2.5 bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50 text-red-600 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t('cancelAptBtn')}</span>
                            </button>
                          </>
                        )}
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                    {t('goodMorningUser', { name: patientName })}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('healthOverview')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatbotOpen(true)}
                  className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
                >
                  <Bot className="w-4 h-4" />
                  <span>{t('askAiAssistant')}</span>
                </button>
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
                        <span>{t('upcomingAppointment')}</span>
                      </div>
                      <h3 className="text-base font-bold">{appointments[0].doctor?.user?.full_name || 'Dr. Rajesh Sharma'}</h3>
                      <p className="text-xs text-teal-200">
                        {appointments[0].doctor?.speciality?.name || t('specGeneralMedicine')} • {appointments[0].appointment_date} • {appointments[0].start_time}
                      </p>
                      <p className="text-[11px] text-teal-300">
                        {t('onlineConsultationSession')}
                      </p>
                    </div>
                  </div>

                  <div className="z-10 flex flex-col items-center sm:items-end w-full md:w-auto">
                    <button
                      onClick={() => navigate(`/consultation/${appointments[0].id}`)}
                      className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-teal-50 text-teal-900 font-bold text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center space-x-2"
                    >
                      <Video className="w-4 h-4 text-teal-700 stroke-[2.5]" />
                      <span>{t('joinVideoCall')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold">Dr. Rajesh Sharma • {t('specGeneralMedicine')}</h3>
                    <p className="text-xs text-teal-200">{t('featuredConsultSubtitle')}</p>
                    <p className="text-[11px] text-teal-300">{t('featuredConsultNote')}</p>
                  </div>
                  <button
                    onClick={() => setActiveNav('Find Doctor')}
                    className="px-6 py-3 bg-white text-teal-900 font-bold text-xs rounded-2xl shadow-md hover:bg-teal-50 transition-all flex items-center space-x-2 flex-shrink-0"
                  >
                    <Stethoscope className="w-4 h-4 text-teal-700" />
                    <span>{t('findADoctor')}</span>
                  </button>
                </div>
              )}

              {/* Vitals Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs text-center text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{t('vitalsBp')}</span>
                  <p className="text-base font-black text-slate-800 mt-1">120/80 <span className="text-[10px] font-normal text-slate-500">mmHg</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">{t('normal')}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{t('vitalsSugar')}</span>
                  <p className="text-base font-black text-slate-800 mt-1">98 <span className="text-[10px] font-normal text-slate-500">mg/dL</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">{t('normal')}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{t('vitalsHeartRate')}</span>
                  <p className="text-base font-black text-slate-800 mt-1">76 <span className="text-[10px] font-normal text-slate-500">bpm</span></p>
                  <span className="text-[10px] font-semibold text-emerald-600">{t('normal')}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{t('vitalsWeightBmi')}</span>
                  <p className="text-base font-black text-slate-800 mt-1">
                    {clinicalProfile.weight_kg ? `${clinicalProfile.weight_kg} kg` : '61 kg'}
                  </p>
                  <span className="text-[10px] font-semibold text-teal-600">
                    {patientBmi ? `${t('bmiLabel')} ${patientBmi}` : t('spo2Normal')}
                  </span>
                </div>
              </div>

              {/* Find Doctor by Speciality */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                    {t('findBySpeciality')}
                  </h2>
                  <button 
                    onClick={() => setActiveNav('Find Doctor')}
                    className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center space-x-1"
                  >
                    <span>{t('viewAllDoctors')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {specialities.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={idx}
                        onClick={() => handleChatbotNavigate('Find Doctor', item.filterName)}
                        className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center space-y-1.5 group"
                      >
                        <div className={`w-11 h-11 rounded-2xl ${item.color} flex items-center justify-center border group-hover:scale-105 transition-transform`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">{item.title}</span>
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
                      <span>{t('myPrescriptions')}</span>
                    </h3>
                    <button
                      onClick={() => setActiveNav('My Prescriptions')}
                      className="text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      {t('viewAllArrow')}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {prescriptions.map((rx) => (
                      <div key={rx.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{rx.drug} - {rx.dosage}</p>
                          <p className="text-[10px] text-slate-500">{t('prescribedByDate', { doctor: rx.doctor, date: rx.date })}</p>
                        </div>
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                          {t((rx.status || 'active').toLowerCase()) || rx.status}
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
                      <span>{t('medicalReports')}</span>
                    </h3>
                    <button
                      onClick={() => setActiveNav('Medical Reports')}
                      className="text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      {t('viewAllArrow')}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {hospitalRecords.slice(0, 3).map((report) => (
                      <div key={report.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{report.title}</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {report.hospital_name || report.record_type} • {report.report_date || (report.created_at || '').slice(0, 10)}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-teal-700 flex-shrink-0">{report.record_type}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              3. FIND DOCTOR TAB (2-Step Page Flow: Step 1 All Doctors -> Step 2 Select Consultation Page)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Find Doctor' && (
            <div className="space-y-6 pb-20">
              {!selectedDoctor ? (
                /* ─── STEP 1 PAGE: ALL DOCTORS DIRECTORY ─── */
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                          {t('step1ChooseDoctor')}
                        </span>
                      </div>
                      <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                        {t('step1Title')}
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t('step1Subtitle')}
                      </p>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={doctorSearch}
                        onChange={(e) => setDoctorSearch(e.target.value)}
                        placeholder={t('searchDoctorPlaceholder')}
                        className="pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>

                  {/* Quick Speciality Filter Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    {['', 'General Medicine', 'Cardiology', 'Dermatology', 'Pediatrics', 'Orthopedics'].map((spec) => {
                      const active = specialityFilter === spec;
                      return (
                        <button
                          key={spec || 'All'}
                          type="button"
                          onClick={() => setSpecialityFilter(spec)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                            active
                              ? 'bg-[#008170] text-white border-[#008170] shadow-xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-800'
                          }`}
                        >
                          {spec || t('allDoctorsCount', { count: doctorsList.length })}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
                        {t('availableSpecialistsCount', { count: visibleDoctors.length })}
                      </h3>
                      {specialityFilter && (
                        <button
                          type="button"
                          onClick={() => setSpecialityFilter('')}
                          className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full hover:bg-teal-100"
                        >
                          {t('filteredBy', { spec: specialityFilter })}
                        </button>
                      )}
                    </div>

                    {visibleDoctors.length === 0 ? (
                      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-2.5 shadow-xs">
                        <p className="text-sm font-bold text-slate-800">{t('noSpecialistsMatch')}</p>
                        <p className="text-xs text-slate-500">{t('noSpecialistsMatchDesc')}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSpecialityFilter('');
                            setDoctorSearch('');
                          }}
                          className="mt-1 px-4 py-2 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold transition-all"
                        >
                          {t('showAllSpecialists')}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {visibleDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            onClick={() => setSelectedDoctor(doc)}
                            className="p-5 rounded-3xl border border-slate-200/80 hover:border-teal-400 hover:shadow-md shadow-xs transition-all cursor-pointer bg-white flex flex-col justify-between group"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start space-x-3.5">
                                  <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-800 font-bold text-base flex items-center justify-center border border-teal-200 flex-shrink-0">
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

                                <div className="text-right flex-shrink-0">
                                  <span className="text-base font-black text-slate-900 block">₹{doc.fee}</span>
                                  <span className="text-[11px] font-bold text-amber-500 flex items-center justify-end space-x-1">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    <span>{doc.rating}</span>
                                  </span>
                                </div>
                              </div>

                              <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-3">
                                &ldquo;{doc.bio}&rdquo;
                              </p>
                            </div>

                            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {(doc.conditionsTreated || []).slice(0, 3).map((tag) => (
                                  <span key={tag} className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-100 text-[10px] font-semibold">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDoctorProfileModal(doc);
                                  }}
                                  className="text-[11px] font-bold text-teal-700 hover:underline"
                                >
                                  {t('viewProfile')}
                                </button>
                                <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#008170] group-hover:bg-[#006e5e] text-white shadow-2xs transition-colors">
                                  <span>{t('selectAndBook')}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* ─── STEP 2 PAGE: DEDICATED SELECT CONSULTATION PAGE ─── */
                <div className="space-y-5 max-w-5xl">
                  {/* Top Navigation & Stepper Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={() => setSelectedDoctor(null)}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors"
                      >
                        {t('backToAllDoctors')}
                      </button>
                      <div>
                        <h1 className="text-lg font-black text-slate-900 tracking-tight">{t('selectConsultationTitle')}</h1>
                        <p className="text-[11px] text-slate-500">{t('bookingWithDoctor', { name: selectedDoctor.name })}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 text-[11px] font-bold">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 flex items-center space-x-1">
                        <Check className="w-3 h-3" />
                        <span>{t('step1DoneBadge')}</span>
                      </span>
                      <span className="text-slate-300">→</span>
                      <span className="px-2.5 py-1 rounded-full bg-[#008170] text-white">
                        {t('step2ActiveBadge')}
                      </span>
                    </div>
                  </div>

                  {/* Clean 2-Column Dedicated Consultation View */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Selected Doctor Summary & Patient Context */}
                    <div className="lg:col-span-5 space-y-4">
                      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start space-x-3">
                            <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white font-black text-lg flex items-center justify-center shadow-sm flex-shrink-0">
                              {selectedDoctor.initial}
                            </div>
                            <div>
                              <div className="flex items-center space-x-1.5">
                                <h2 className="text-base font-bold text-slate-900">{selectedDoctor.name}</h2>
                                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                              </div>
                              <p className="text-xs font-semibold text-teal-700">{selectedDoctor.speciality}</p>
                              {selectedDoctor.subSpeciality && (
                                <p className="text-[11px] text-slate-500">{selectedDoctor.subSpeciality}</p>
                              )}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center space-x-1 flex-shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{selectedDoctor.rating}</span>
                          </span>
                        </div>

                        <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                          <p><strong className="text-slate-800">{t('qualificationsLabel')}</strong> {selectedDoctor.qualifications}</p>
                          <p><strong className="text-slate-800">{t('registrationLabel')}</strong> {selectedDoctor.council}</p>
                          {selectedDoctor.hospital && (
                            <p><strong className="text-slate-800">{t('hospitalLabel')}</strong> {selectedDoctor.hospital}</p>
                          )}
                          {selectedDoctor.languages && (
                            <p><strong className="text-slate-800">{t('languagesLabel')}</strong> {selectedDoctor.languages.join(', ')}</p>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 italic leading-relaxed">
                          &ldquo;{selectedDoctor.bio}&rdquo;
                        </p>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setDoctorProfileModal(selectedDoctor)}
                            className="text-xs font-bold text-teal-700 hover:underline"
                          >
                            {t('viewFullDoctorProfile')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedDoctor(null)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800"
                          >
                            {t('changeDoctor')}
                          </button>
                        </div>
                      </div>

                      {/* Pre-Visit Patient Notes & Auto-Attached EHR */}
                      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                          <ShieldCheck className="w-4 h-4 text-teal-700" />
                          <span>{t('preVisitClinicalSnapshot')}</span>
                        </h3>
                        <div className="text-[11px] text-slate-600 space-y-1 bg-teal-50/50 p-3 rounded-2xl border border-teal-100">
                          <p><strong>{t('bloodGroupShort')}</strong> {clinicalProfile.blood_group || t('notSet')} • <strong>{t('allergiesShort')}</strong> {clinicalProfile.allergies || t('noneReported')}</p>
                          <p><strong>{t('reportsSharedLabel')}</strong> {t('reportsAttachedCount', { count: hospitalRecords.length })}</p>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            {t('visitReasonLabel')}
                          </label>
                          <textarea
                            rows={2}
                            value={visitNote}
                            onChange={(e) => setVisitNote(e.target.value)}
                            placeholder={t('visitReasonPlaceholder')}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Neat Select Consultation Box */}
                    <div className="lg:col-span-7">
                      <div className="bg-white rounded-3xl p-6 border border-teal-200/90 shadow-md space-y-5">
                        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-teal-800 font-bold text-sm">
                            <Calendar className="w-4 h-4" />
                            <span>{t('configureConsultation')}</span>
                          </div>
                          <span className="text-xs font-black text-teal-800 bg-teal-50 px-3 py-1 rounded-full border border-teal-100">
                            {t('feeBadge', { fee: selectedDoctor.fee })}
                          </span>
                        </div>

                        {/* Step A: Consultation Mode */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-2">
                            {t('stepChooseMode')}
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                              { id: 'Video', label: t('modeVideo'), sub: t('modeVideoSub'), Icon: Video },
                              { id: 'Audio', label: t('modeAudio'), sub: t('modeAudioSub'), Icon: Phone },
                              { id: 'Chat', label: t('modeChat'), sub: t('modeChatSub'), Icon: FileText },
                              { id: 'In-person', label: t('modeInPerson'), sub: t('modeInPersonSub'), Icon: MapPin },
                            ].map(({ id, label, sub, Icon }) => {
                              const active = consultMode === id;
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => setConsultMode(id)}
                                  className={`p-3 rounded-2xl border text-left transition-all ${
                                    active
                                      ? 'bg-[#008170] text-white border-[#008170] shadow-sm'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50/60'
                                  }`}
                                >
                                  <Icon className={`w-4 h-4 mb-1 ${active ? 'text-white' : 'text-teal-700'}`} />
                                  <span className="font-bold text-xs block">{label}</span>
                                  <span className={`text-[10px] ${active ? 'text-teal-100' : 'text-slate-400'}`}>{sub}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Step B: Date Picker */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">
                            {t('stepChooseDate')}
                          </label>
                          <input
                            type="date"
                            value={bookingDate}
                            onChange={(e) => setBookingDate(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
                          />
                        </div>

                        {/* Step C: Spacious Time Slots Grid */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-2">
                            {t('stepChooseSlot')}
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {timeSlots.map((slot, i) => {
                              const isSlotSelected = selectedSlot.start === slot.start;
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => setSelectedSlot(slot)}
                                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all text-center border ${
                                    isSlotSelected
                                      ? 'bg-[#008170] text-white border-[#008170] shadow-sm'
                                      : 'bg-slate-50 hover:bg-teal-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {slot.start} – {slot.end}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Booking Summary */}
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/70 space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('doctorAndMode')}</span>
                            <span className="font-bold text-slate-900">{selectedDoctor.name} • {consultMode}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('scheduledSlot')}</span>
                            <span className="font-bold text-teal-800">{bookingDate} • {selectedSlot.start} – {selectedSlot.end}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('slotHoldGuarantee')}</span>
                            <span className="font-bold text-amber-600">{t('slotHoldMinutes')}</span>
                          </div>
                          <div className="flex justify-between items-baseline pt-2 border-t border-slate-200/70">
                            <span className="font-bold text-slate-900">{t('consultationFeeLabel')}</span>
                            <span className="text-xl font-black text-teal-800">₹{selectedDoctor.fee}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowPaymentModal(true)}
                          className="w-full py-3.5 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-2"
                        >
                          <span>{t('holdSlotAndPay', { fee: selectedDoctor.fee })}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              4. MY PRESCRIPTIONS TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'My Prescriptions' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {t('myPrescriptionsTitle')}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('myPrescriptionsSubtitle')}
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
                        <p className="text-xs text-slate-600 font-medium">{rx.dosage} • {t('durationLabel')} {rx.duration}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{t('prescribedByDate', { doctor: rx.doctor, date: rx.date })} • ID: {rx.id}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        {t((rx.status || 'active').toLowerCase()) || rx.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadPrescriptionPdf(rx, { name: patientName, id: patientId })}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('downloadRx')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              5. HEALTH RECORDS TAB (Real-time synced Hospital Reports)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Health Records' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {t('healthRecordsTitle')}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('healthRecordsSubtitle')}
                </p>
              </div>

              <HospitalReportsSection
                records={hospitalRecords}
                userId={user?.id}
                token={token}
                patientName={patientName}
                onRecordsChanged={refreshPatientClinicalData}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              5b. MEDICAL REPORTS TAB
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Medical Reports' && (
            <div className="space-y-6 pb-16">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                    <FileCheck2 className="w-6 h-6 text-teal-700" />
                    <span>{t('medicalReports')}</span>
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('medicalReportsSubtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('Dashboard')}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  {t('backToDashboard')}
                </button>
              </div>

              <HospitalReportsSection
                records={hospitalRecords}
                userId={user?.id}
                token={token}
                patientName={patientName}
                onRecordsChanged={refreshPatientClinicalData}
                title={t('medicalReports')}
                subtitle={t('medicalReportsCardSubtitle')}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              6. PATIENT PROFILE TAB (Comprehensive EHR Profile + Hospital Reports Vault)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Profile' && (
            <div className="space-y-6 max-w-5xl">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                    <User className="w-6 h-6 text-teal-700" />
                    <span>{t('myProfileTitle')}</span>
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('myProfileSubtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('Dashboard')}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  {t('backToDashboard')}
                </button>
              </div>

              {clinicalSavedMsg && (
                <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{clinicalSavedMsg}</span>
                </div>
              )}

              {/* Patient Identity, ABHA & Live Vitals Card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-3 sm:space-y-0 sm:space-x-5">
                    <div className="flex flex-col items-center space-y-2 flex-shrink-0">
                      <label
                        className="relative w-20 h-20 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-xl shadow-md border-2 border-teal-500 overflow-hidden cursor-pointer group"
                        title="Upload patient photo (JPG, PNG, WEBP, GIF, SVG, etc.)"
                      >
                        {clinicalProfile.profile_photo_url ? (
                          <img
                            src={clinicalProfile.profile_photo_url}
                            alt={patientName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{patientInitials}</span>
                        )}
                        <div className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Camera className="w-5 h-5 text-white" />
                        </div>
                        <input
                          type="file"
                          accept="image/*,*/*"
                          onChange={handlePatientPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <div className="flex items-center space-x-2">
                        <label className="text-[10px] font-bold text-teal-700 hover:underline cursor-pointer flex items-center space-x-1">
                          <Camera className="w-3 h-3" />
                          <span>{clinicalProfile.profile_photo_url ? 'Change Photo' : 'Upload Photo'}</span>
                          <input
                            type="file"
                            accept="image/*,*/*"
                            onChange={handlePatientPhotoUpload}
                            className="hidden"
                          />
                        </label>
                        {clinicalProfile.profile_photo_url && (
                          <button
                            type="button"
                            onClick={handleRemovePatientPhoto}
                            className="text-[10px] font-bold text-red-600 hover:underline flex items-center space-x-0.5"
                            title="Remove photo"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h2 className="text-lg font-bold text-slate-900">{patientName}</h2>
                        <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                          {t('verifiedPatient')}
                        </span>
                        {clinicalProfile.blood_group && (
                          <span className="px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold rounded-full">
                            {t('bloodPrefix')} {clinicalProfile.blood_group}
                          </span>
                        )}
                        {clinicalProfile.abha_id && (
                          <span className="px-2.5 py-0.5 bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-bold rounded-full">
                            {t('abhaPrefix')} {clinicalProfile.abha_id}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center space-x-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                          <span>ID: <strong className="text-slate-700">{patientId}</strong></span>
                        </span>
                        <span className="flex items-center space-x-1.5">
                          <Mail className="w-3.5 h-3.5 text-teal-600" />
                          <span>{patientEmail}</span>
                        </span>
                        <span className="flex items-center space-x-1.5">
                          <Phone className="w-3.5 h-3.5 text-teal-600" />
                          <span>{clinicalProfile.phone || '+91 98401 44512'}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        <span>{t('dobLabel')} <strong className="text-slate-700">{clinicalProfile.date_of_birth || '—'}</strong></span>
                        <span>{t('genderLabel')} <strong className="text-slate-700 capitalize">{clinicalProfile.gender || '—'}</strong></span>
                        <span>{t('languagePrefLabel')} <strong className="text-slate-700">{clinicalProfile.preferred_language || 'English'}</strong></span>
                        <span>{t('organDonorLabel')} <strong className="text-emerald-700">{clinicalProfile.organ_donor || t('notSet')}</strong></span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setClinicalDraft(clinicalProfile);
                      setEditingClinical((prev) => !prev);
                      setClinicalSavedMsg('');
                    }}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-xs font-bold text-teal-800 transition-colors self-center sm:self-start flex-shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{editingClinical ? t('cancelEdit') : t('editFullProfile')}</span>
                  </button>
                </div>

                {/* Live Vitals & Anthropometrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('heightWeightBmi')}</span>
                    <span className="font-bold text-slate-800 mt-0.5 block">
                      {clinicalProfile.height_cm ? `${clinicalProfile.height_cm} cm` : '—'} •{' '}
                      {clinicalProfile.weight_kg ? `${clinicalProfile.weight_kg} kg` : '—'}
                    </span>
                    <span className="text-[10px] font-semibold text-teal-700">
                      {patientBmi ? `${t('bmiLabel')} ${patientBmi}` : t('bmiPending')}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center space-x-1">
                      <Heart className="w-3 h-3 text-rose-500" />
                      <span>{t('bpAndHeartRate')}</span>
                    </span>
                    <span className="font-bold text-slate-800 mt-0.5 block">
                      {clinicalProfile.blood_pressure || '—'}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {t('pulseLabel')} {clinicalProfile.heart_rate_bpm ? `${clinicalProfile.heart_rate_bpm} bpm` : '—'} • SpO2: {clinicalProfile.spo2 || '—'}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center space-x-1">
                      <Droplets className="w-3 h-3 text-teal-600" />
                      <span>{t('bloodSugarTemp')}</span>
                    </span>
                    <span className="font-bold text-slate-800 mt-0.5 block truncate" title={clinicalProfile.blood_sugar || '—'}>
                      {clinicalProfile.blood_sugar || t('notRecorded')}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {t('tempLabel')} {clinicalProfile.temperature_f ? `${clinicalProfile.temperature_f} °F` : '—'}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                    <span className="text-[10px] font-bold text-amber-800 uppercase flex items-center space-x-1">
                      <AlertTriangle className="w-3 h-3" />
                      <span>{t('knownAllergiesLabel')}</span>
                    </span>
                    <span className="font-bold text-slate-900 mt-0.5 block truncate" title={clinicalProfile.allergies || t('noneReported')}>
                      {clinicalProfile.allergies || t('noneReported')}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-700 block truncate">
                      {clinicalProfile.chronic_conditions || t('noChronicCondition')}
                    </span>
                  </div>
                </div>

                {/* Inline Full Profile Editor */}
                {editingClinical && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const saved = await savePatientClinicalProfile(user?.id, token, clinicalDraft);
                      setClinicalProfile(saved);
                      setEditingClinical(false);
                      setClinicalSavedMsg(t('profileSavedToast'));
                      setTimeout(() => setClinicalSavedMsg(''), 3500);
                    }}
                    className="pt-4 border-t border-slate-200 space-y-5"
                  >
                    {/* Section 1: Identity & Demographics */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider">{t('sec1Identity')}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('abhaIdField')}</label>
                          <input
                            type="text"
                            value={clinicalDraft.abha_id || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, abha_id: e.target.value }))}
                            placeholder="91-XXXX-XXXX-XXXX"
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('dobField')}</label>
                          <input
                            type="date"
                            value={clinicalDraft.date_of_birth || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, date_of_birth: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('genderField')}</label>
                          <select
                            value={clinicalDraft.gender || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, gender: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          >
                            <option value="">{t('selectOption')}</option>
                            <option value="female">{t('genderFemale')}</option>
                            <option value="male">{t('genderMale')}</option>
                            <option value="other">{t('genderOther')}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('bloodGroupField')}</label>
                          <select
                            value={clinicalDraft.blood_group || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, blood_group: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          >
                            <option value="">{t('selectOption')}</option>
                            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                              <option key={bg} value={bg}>{bg}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('maritalStatusField')}</label>
                          <select
                            value={clinicalDraft.marital_status || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, marital_status: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          >
                            <option value="Single">Single</option>
                            <option value="Married">Married</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('occupationField')}</label>
                          <input
                            type="text"
                            value={clinicalDraft.occupation || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, occupation: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('preferredLangField')}</label>
                          <input
                            type="text"
                            value={clinicalDraft.preferred_language || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, preferred_language: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('organDonorField')}</label>
                          <select
                            value={clinicalDraft.organ_donor || ''}
                            onChange={(e) => setClinicalDraft((d) => ({ ...d, organ_donor: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                          >
                            <option value="Registered">{t('donorRegistered')}</option>
                            <option value="Not Registered">{t('donorNotRegistered')}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Vitals & Measurements */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider">{t('sec2Vitals')}</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('heightCmField')}</label>
                          <input type="number" min="30" max="250" step="0.1" value={clinicalDraft.height_cm || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, height_cm: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('weightKgField')}</label>
                          <input type="number" min="1" max="400" step="0.1" value={clinicalDraft.weight_kg || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, weight_kg: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('bpField')}</label>
                          <input type="text" value={clinicalDraft.blood_pressure || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, blood_pressure: e.target.value }))} placeholder="120/80 mmHg" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('heartRateField')}</label>
                          <input type="text" value={clinicalDraft.heart_rate_bpm || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, heart_rate_bpm: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('spo2Field')}</label>
                          <input type="text" value={clinicalDraft.spo2 || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, spo2: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('tempFField')}</label>
                          <input type="text" value={clinicalDraft.temperature_f || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, temperature_f: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('bloodSugarField')}</label>
                          <input type="text" value={clinicalDraft.blood_sugar || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, blood_sugar: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Medical & Surgical History */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider">{t('sec3MedicalHistory')}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('allergiesField')}</label>
                          <input type="text" value={clinicalDraft.allergies || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, allergies: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('chronicField')}</label>
                          <input type="text" value={clinicalDraft.chronic_conditions || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, chronic_conditions: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('currentMedsField')}</label>
                          <input type="text" value={clinicalDraft.current_medications || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, current_medications: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('pastSurgeriesField')}</label>
                          <input type="text" value={clinicalDraft.past_surgeries || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, past_surgeries: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('familyHistoryField')}</label>
                          <input type="text" value={clinicalDraft.family_history || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, family_history: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('vaccinationsField')}</label>
                          <input type="text" value={clinicalDraft.vaccinations || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, vaccinations: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                      </div>
                    </div>

                    {/* Section 4: Lifestyle & Contact / Address */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider">{t('sec4Lifestyle')}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('smokingField')}</label>
                          <select value={clinicalDraft.smoking_status || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, smoking_status: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">
                            <option value="Non-smoker">Non-smoker</option>
                            <option value="Former smoker">Former smoker</option>
                            <option value="Occasional">Occasional</option>
                            <option value="Regular">Regular</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('alcoholField')}</label>
                          <select value={clinicalDraft.alcohol_use || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, alcohol_use: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">
                            <option value="None">None</option>
                            <option value="Occasional / Social">Occasional / Social</option>
                            <option value="Moderate">Moderate</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('dietField')}</label>
                          <select value={clinicalDraft.diet_preference || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, diet_preference: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">
                            <option value="Vegetarian">Vegetarian</option>
                            <option value="Non-Vegetarian">Non-Vegetarian</option>
                            <option value="Eggetarian">Eggetarian</option>
                            <option value="Vegan">Vegan</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('exerciseField')}</label>
                          <input type="text" value={clinicalDraft.exercise_level || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, exercise_level: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('sleepField')}</label>
                          <input type="text" value={clinicalDraft.sleep_hours || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, sleep_hours: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('mobilePhoneField')}</label>
                          <input type="tel" value={clinicalDraft.phone || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, phone: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('streetAddressField')}</label>
                          <input type="text" value={clinicalDraft.address_line || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, address_line: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('cityStatePinField')}</label>
                          <input type="text" value={`${clinicalDraft.city || ''}${clinicalDraft.state ? `, ${clinicalDraft.state}` : ''}${clinicalDraft.pincode ? ` - ${clinicalDraft.pincode}` : ''}`} onChange={(e) => setClinicalDraft((d) => ({ ...d, city: e.target.value, state: '', pincode: '' }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('emergencyNameField')}</label>
                          <input type="text" value={clinicalDraft.emergency_contact_name || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, emergency_contact_name: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('relationshipField')}</label>
                          <input type="text" value={clinicalDraft.emergency_contact_relation || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, emergency_contact_relation: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('emergencyPhoneField')}</label>
                          <input type="tel" value={clinicalDraft.emergency_contact_phone || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, emergency_contact_phone: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                      </div>
                    </div>

                    {/* Section 5: Insurance & Preferred Providers */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider">{t('sec5Insurance')}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('insuranceProviderField')}</label>
                          <input type="text" value={clinicalDraft.insurance_provider || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, insurance_provider: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('policyNumberField')}</label>
                          <input type="text" value={clinicalDraft.insurance_policy_no || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, insurance_policy_no: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('sumInsuredField')}</label>
                          <input type="text" value={clinicalDraft.sum_insured || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, sum_insured: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('policyValidTillField')}</label>
                          <input type="date" value={clinicalDraft.insurance_valid_till || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, insurance_valid_till: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('preferredPharmacyField')}</label>
                          <input type="text" value={clinicalDraft.preferred_pharmacy || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, preferred_pharmacy: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('preferredLabField')}</label>
                          <input type="text" value={clinicalDraft.preferred_lab || ''} onChange={(e) => setClinicalDraft((d) => ({ ...d, preferred_lab: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-2 pt-2">
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('saveCompleteProfile')}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Detailed EHR Sections Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Clinical & Medical History */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Stethoscope className="w-4 h-4 text-teal-700" />
                    <span>{t('clinicalMedicalHistoryCard')}</span>
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('currentMedsLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.current_medications || t('noneReported')}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('pastSurgeriesLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.past_surgeries || t('noneReported')}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('familyHistoryLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.family_history || t('noneReported')}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('vaccinationsLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.vaccinations || t('notUpdated')}</span>
                    </div>
                  </div>
                </div>

                {/* Lifestyle, Habits & Personal Details */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-teal-700" />
                    <span>{t('lifestyleWellnessCard')}</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('smokingAlcoholLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.smoking_status || '—'} • {clinicalProfile.alcohol_use || '—'}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('dietSleepLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.diet_preference || '—'} • {clinicalProfile.sleep_hours ? `${clinicalProfile.sleep_hours}h` : '—'}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('activityOccupationLabel')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.exercise_level || '—'} • {clinicalProfile.occupation || '—'} ({clinicalProfile.marital_status || '—'})</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-teal-600" />
                        <span>{t('residentialAddressLabel')}</span>
                      </span>
                      <span className="font-semibold text-slate-800 block mt-0.5">
                        {clinicalProfile.address_line || '—'}{clinicalProfile.city ? `, ${clinicalProfile.city}` : ''}{clinicalProfile.state ? `, ${clinicalProfile.state}` : ''}{clinicalProfile.pincode ? ` - ${clinicalProfile.pincode}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-500">{t('altPhoneLabel')} {clinicalProfile.alternate_phone || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Emergency Contacts & Caregivers */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-teal-700" />
                    <span>{t('emergencyContactsCard')}</span>
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100">
                      <span className="text-[10px] font-bold text-rose-700 uppercase block">{t('primaryEmergencyContact')}</span>
                      <span className="font-bold text-slate-900 block mt-0.5">
                        {clinicalProfile.emergency_contact_name || t('notSet')} {clinicalProfile.emergency_contact_relation ? `(${clinicalProfile.emergency_contact_relation})` : ''}
                      </span>
                      <span className="text-slate-600 font-semibold">{clinicalProfile.emergency_contact_phone || '—'}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('secondaryEmergencyContact')}</span>
                      <span className="font-semibold text-slate-800">{clinicalProfile.secondary_emergency_contact || t('notSet')}</span>
                    </div>
                  </div>
                </div>

                {/* Health Insurance & Preferred Care Network */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                    <Shield className="w-4 h-4 text-teal-700" />
                    <span>{t('insuranceProvidersCard')}</span>
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-teal-700 uppercase block">{t('healthInsuranceTpa')}</span>
                        <span className="font-bold text-slate-900 block">{clinicalProfile.insurance_provider || t('notLinked')}</span>
                        <span className="text-[11px] text-slate-600">
                          {t('policyShort')} <strong>{clinicalProfile.insurance_policy_no || '—'}</strong> • {t('validTillShort')} {clinicalProfile.insurance_valid_till || '—'}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-white border border-teal-200 text-teal-800 font-black text-xs flex-shrink-0">
                        {clinicalProfile.sum_insured || '—'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('preferredPharmacyLabLabel')}</span>
                      <span className="font-semibold text-slate-800 block">{t('pharmacyShort')} {clinicalProfile.preferred_pharmacy || '—'}</span>
                      <span className="font-semibold text-slate-800 block">{t('labShort')} {clinicalProfile.preferred_lab || '—'} • {t('primaryDoctorShort')} {clinicalProfile.primary_care_doctor || '—'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Aadhaar Card Photocopy (PDF Format & Any Image/Doc Upload) */}
              <AadhaarCardSection
                aadhaarDoc={aadhaarCard}
                userId={user?.id}
                patientName={patientName}
                patientId={patientId}
                onAadhaarChanged={refreshPatientClinicalData}
              />

              {/* Health Insurance Card (CMCHIS) Section in Patient Profile */}
              <CMCHISCardSection
                card={cmchisCard}
                userId={user?.id}
                token={token}
                patientName={patientName}
                onCardChanged={refreshPatientClinicalData}
                t={t}
              />

              {/* Medical Reports Vault (Directly in Patient Profile) */}
              <HospitalReportsSection
                records={hospitalRecords}
                userId={user?.id}
                token={token}
                patientName={patientName}
                onRecordsChanged={refreshPatientClinicalData}
                title={t('medicalReports')}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              NOTIFICATIONS TAB (Automated Appointment Reminders & Logs)
          ══════════════════════════════════════════════════════════ */}
          {activeNav === 'Notifications' && (
            <NotificationsCenter
              role="patient"
              token={token}
              t={t}
              onActionNavigate={handleNotificationNavigate}
            />
          )}

          </div>
        </main>
      </div>

      {/* Reschedule Appointment Modal */}
      {rescheduleModalApt && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRescheduleModalApt(null);
          }}
        >
          <form
            onSubmit={handleSubmitReschedule}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 text-teal-700" />
                <span>{t('rescheduleModalTitle')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleModalApt(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {t('newDateLabel')}
              </label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-2">
                {t('newTimeSlotLabel')}
              </label>
              <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                {timeSlots.map((slot, i) => {
                  const selected = rescheduleSlot.start === slot.start;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRescheduleSlot(slot)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border ${
                        selected
                          ? 'bg-[#008170] text-white border-[#008170]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-teal-50'
                      }`}
                    >
                      {slot.start}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleModalApt(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {t('confirmRescheduleBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          PAYMENT MODAL (UPI QR Generator + Credit/Debit Card + Receipt)
      ───────────────────────────────────────────────────────────── */}
      {showPaymentModal && selectedDoctor && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPaymentModal(false);
          }}
        >
          <div className="max-w-xl w-full animate-in fade-in zoom-in-95 duration-200">
            <PaymentGatewayPanel
              doctorName={selectedDoctor.name}
              speciality={selectedDoctor.speciality}
              consultMode={consultMode}
              bookingDate={bookingDate}
              slotLabel={`${selectedSlot.start} - ${selectedSlot.end}`}
              fee={selectedDoctor.fee}
              patientName={patientName}
              patientId={patientId}
              paymentMethod={paymentMethod}
              onChangePaymentMethod={setPaymentMethod}
              onConfirmBooking={handleConfirmPayment}
              onCancel={() => setShowPaymentModal(false)}
              onFinishToAppointments={() => {
                setShowPaymentModal(false);
                setActiveNav('Appointments');
              }}
            />
          </div>
        </div>
      )}
      {/* Doctor Full Profile Modal (Practo / Apollo style) */}
      {doctorProfileModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDoctorProfileModal(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-6 py-4 bg-gradient-to-r from-teal-800 to-teal-700 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center font-black text-base">
                  {doctorProfileModal.initial}
                </div>
                <div>
                  <h3 className="text-sm font-bold">{doctorProfileModal.name}</h3>
                  <p className="text-[11px] text-teal-100">
                    {doctorProfileModal.speciality} • {doctorProfileModal.subSpeciality || 'Verified Specialist'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDoctorProfileModal(null)}
                className="p-1.5 rounded-xl hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('ratingLabel')}</span>
                  <span className="font-black text-slate-900">{doctorProfileModal.rating}★ ({doctorProfileModal.reviewCount || 120})</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('consultsLabel')}</span>
                  <span className="font-black text-slate-900">{doctorProfileModal.consultations || '900'}+</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-teal-50 border border-teal-100">
                  <span className="text-[10px] font-bold text-teal-700 uppercase block">{t('feeLabel')}</span>
                  <span className="font-black text-teal-900">₹{doctorProfileModal.fee}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('qualificationsAndReg')}</span>
                <p className="font-semibold text-slate-900">{doctorProfileModal.qualifications}</p>
                <p className="text-[11px] text-teal-700 font-medium">{doctorProfileModal.council}</p>
              </div>

              {doctorProfileModal.hospital && (
                <div className="flex items-center space-x-2 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <Building2 className="w-4 h-4 text-teal-700 flex-shrink-0" />
                  <span><strong>{t('primaryHospital')}</strong> {doctorProfileModal.hospital}</span>
                </div>
              )}

              {doctorProfileModal.education && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center space-x-1">
                    <GraduationCap className="w-3.5 h-3.5 text-teal-700" />
                    <span>{t('educationLabel')}</span>
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                    {doctorProfileModal.education.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

              {doctorProfileModal.conditionsTreated && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('conditionsTreatedLabel')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {doctorProfileModal.conditionsTreated.map((c) => (
                      <span key={c} className="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="bg-slate-50 p-3 rounded-2xl border border-slate-100 italic text-slate-600">
                &ldquo;{doctorProfileModal.bio}&rdquo;
              </p>
              <p className="text-[11px] text-slate-500">
                {t('languagesLabel')} {(doctorProfileModal.languages || []).join(', ')} • {t('freeFollowUpDays', { days: doctorProfileModal.freeFollowUpDays || 7 })}
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDoctor(doctorProfileModal);
                  setDoctorProfileModal(null);
                }}
                className="px-4 py-2 bg-[#0d5248] hover:bg-[#093c34] text-white rounded-xl text-xs font-bold"
              >
                {t('selectDoctorAndBook')}
              </button>
              <button
                type="button"
                onClick={() => setDoctorProfileModal(null)}
                className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-700"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating AI Health Assistant Chatbot */}
      <AIChatbot
        isOpen={chatbotOpen}
        onToggle={setChatbotOpen}
        onNavigateTab={handleChatbotNavigate}
        onSelectProposedBooking={handleSelectProposedBooking}
        patientName={patientName}
        preferredLanguage={currentLang}
        hospitalRecords={hospitalRecords}
        clinicalProfile={clinicalProfile}
      />
    </div>
  );
};

export default PatientExactDashboard;
