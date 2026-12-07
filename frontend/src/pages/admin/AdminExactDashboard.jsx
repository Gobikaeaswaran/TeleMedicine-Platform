import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchAdminCmchisCards,
  fetchCmchisPreviewUrl,
  verifyAdminCmchisCard,
} from '../../utils/patientRecordsStore';
import {
  Users, Stethoscope, Calendar, IndianRupee, Check, X,
  AlertCircle, ShieldCheck, ChevronRight, Search, Bell,
  LayoutDashboard, CreditCard, MessageSquare, FileCheck2, UserCog,
  Settings, HelpCircle, LogOut, Activity, Lock, Eye,
  Package, Star, BarChart2, Heart, Zap, Award, Edit, Plus, Clock, Video, Phone, Mail
} from 'lucide-react';

const getTodayIso = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const AdminExactDashboard = ({ onLogout }) => {
  const { token } = useAuth();
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [cmchisCards, setCmchisCards] = useState([]);
  const [cmchisFilter, setCmchisFilter] = useState('all');
  const [cmchisPreviewCard, setCmchisPreviewCard] = useState(null);
  const [cmchisPreviewAsset, setCmchisPreviewAsset] = useState(null);
  const [cmchisRejectTarget, setCmchisRejectTarget] = useState(null);
  const [cmchisRejectReason, setCmchisRejectReason] = useState('');
  const [cmchisNotice, setCmchisNotice] = useState('');
  const [cmchisError, setCmchisError] = useState('');

  const loadAdminCmchis = async () => {
    const cards = await fetchAdminCmchisCards(token);
    setCmchisCards(cards);
  };

  useEffect(() => {
    loadAdminCmchis();
    const onUpdated = () => loadAdminCmchis();
    window.addEventListener('telemed_patient_data_updated', onUpdated);
    return () => window.removeEventListener('telemed_patient_data_updated', onUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleOpenCmchisPreview = async (card) => {
    setCmchisPreviewCard(card);
    const asset = await fetchCmchisPreviewUrl(card, token);
    setCmchisPreviewAsset(asset);
  };

  const handleCloseCmchisPreview = () => {
    if (cmchisPreviewAsset?.revoke && cmchisPreviewAsset.url) {
      URL.revokeObjectURL(cmchisPreviewAsset.url);
    }
    setCmchisPreviewAsset(null);
    setCmchisPreviewCard(null);
  };

  const handleVerifyCmchis = async (card) => {
    setCmchisError('');
    setCmchisNotice('');
    try {
      await verifyAdminCmchisCard(token, card.id, { action: 'verify' }, card);
      await loadAdminCmchis();
      setCmchisNotice(`Verified CMCHIS card (${card.card_number_masked}) for ${card.cardholder_name}.`);
      setAuditEvents((logs) => [
        { text: `CMCHIS card (${card.card_number_masked}) verified for ${card.cardholder_name}`, time: 'Just now', role: 'Admin' },
        ...logs,
      ]);
    } catch (err) {
      setCmchisError(err?.message || 'Failed to verify CMCHIS card.');
    }
  };

  const handleRejectCmchisSubmit = async (e) => {
    e.preventDefault();
    if (!cmchisRejectTarget) return;
    setCmchisError('');
    setCmchisNotice('');
    try {
      await verifyAdminCmchisCard(
        token,
        cmchisRejectTarget.id,
        { action: 'reject', rejection_reason: cmchisRejectReason },
        cmchisRejectTarget
      );
      await loadAdminCmchis();
      setCmchisNotice(`Rejected CMCHIS card (${cmchisRejectTarget.card_number_masked}) with reason recorded.`);
      setAuditEvents((logs) => [
        { text: `CMCHIS card (${cmchisRejectTarget.card_number_masked}) rejected: ${cmchisRejectReason}`, time: 'Just now', role: 'Admin' },
        ...logs,
      ]);
      setCmchisRejectTarget(null);
      setCmchisRejectReason('');
    } catch (err) {
      setCmchisError(err?.message || 'Failed to reject CMCHIS card.');
    }
  };

  // Settings State
  const [platformName, setPlatformName] = useState('TelemediCare Platform');
  const [commissionRate, setCommissionRate] = useState('15');
  const [autoVerifyDoctors, setAutoVerifyDoctors] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [savedSettings, setSavedSettings] = useState(false);

  // Dynamic Data States
  const todayDate = getTodayIso();

  const [pendingDoctors, setPendingDoctors] = useState([
    {
      id: 'doc-01',
      initials: 'ER',
      name: 'Dr. Emily Rodriguez',
      dept: 'Cardiology',
      time: 'Submitted 2 days ago',
      license: 'MCI-98231',
      council: 'Delhi Medical Council',
      qualifications: 'MBBS, MD, DM (Cardiology)',
      passedOutYear: 2014,
      experience: 10,
      fee: 750,
      languages: 'English, Hindi',
      email: 'emily.rodriguez@telemedicare.com',
      phone: '+91 98201 44120',
      bio: 'Interventional & preventive cardiologist focusing on hypertension, lipid disorders, and cardiac rehab.',
      status: 'Pending',
    },
    {
      id: 'doc-02',
      initials: 'KT',
      name: 'Dr. Ken Tran',
      dept: 'Pediatrics',
      time: 'Submitted 1 day ago',
      license: 'TMC-44109',
      council: 'Tamil Nadu Medical Council',
      qualifications: 'MBBS, MD (Pediatrics)',
      passedOutYear: 2016,
      experience: 8,
      fee: 500,
      languages: 'English, Tamil',
      email: 'ken.tran@telemedicare.com',
      phone: '+91 98402 33118',
      bio: 'Pediatrician specializing in infant nutrition, developmental milestones, and childhood respiratory care.',
      status: 'Pending',
    },
    {
      id: 'doc-03',
      initials: 'AS',
      name: 'Dr. Aisha Singh',
      dept: 'Dermatology',
      time: 'Submitted 5 hours ago',
      license: 'MMC-77922',
      council: 'Maharashtra Medical Council',
      qualifications: 'MBBS, DVD, MD (Dermatology)',
      passedOutYear: 2015,
      experience: 9,
      fee: 650,
      languages: 'English, Hindi, Marathi',
      email: 'aisha.singh@telemedicare.com',
      phone: '+91 97654 22190',
      bio: 'Clinical dermatologist experienced in eczema, acne therapy, fungal infections, and pediatric skin care.',
      status: 'Pending',
    },
    {
      id: 'doc-04',
      initials: 'MB',
      name: 'Dr. Marcus Bell',
      dept: 'Neurology',
      time: 'Submitted 1 hour ago',
      license: 'KMC-66512',
      council: 'Karnataka Medical Council',
      qualifications: 'MBBS, MD, DM (Neurology)',
      passedOutYear: 2012,
      experience: 12,
      fee: 900,
      languages: 'English, Kannada, Hindi',
      email: 'marcus.bell@telemedicare.com',
      phone: '+91 99001 55870',
      bio: 'Consultant neurologist handling migraine management, neuropathy, epilepsy follow-ups, and stroke care.',
      status: 'Pending',
    },
  ]);

  const [allDoctors, setAllDoctors] = useState([
    {
      id: 'D-101',
      initials: 'EC',
      name: 'Dr. Emily Carter',
      dept: 'Cardiology',
      license: 'DMC-11904',
      council: 'Delhi Medical Council',
      qualifications: 'MBBS, MD, DM (Cardiology - AIIMS)',
      passedOutYear: 2010,
      experience: 14,
      fee: 800,
      languages: 'English, Hindi',
      email: 'emily.carter@telemedicare.com',
      phone: '+91 98111 40210',
      bio: 'Senior Consultant Cardiologist managing chronic hypertension, arrhythmia, and post-procedure recovery.',
      rating: 4.9,
      consultations: 142,
      status: 'Verified',
    },
    {
      id: 'D-102',
      initials: 'RS',
      name: 'Dr. Rajesh Sharma',
      dept: 'General Medicine',
      license: 'DMC-24819',
      council: 'Delhi Medical Council',
      qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi)',
      passedOutYear: 2011,
      experience: 14,
      fee: 400,
      languages: 'English, Hindi, Punjabi',
      email: 'dr.sharma@telemed.com',
      phone: '+91 98101 23456',
      bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes, and preventive medicine.',
      rating: 4.9,
      consultations: 128,
      status: 'Verified',
    },
    {
      id: 'D-103',
      initials: 'AI',
      name: 'Dr. Ananya Iyer',
      dept: 'Dermatology',
      license: 'TMC-78902',
      council: 'Tamil Nadu Medical Council',
      qualifications: 'MBBS, DVD, MD (Dermatology)',
      passedOutYear: 2015,
      experience: 10,
      fee: 699,
      languages: 'English, Tamil, Hindi',
      email: 'dr.ananya@telemed.com',
      phone: '+91 98400 78902',
      bio: 'Dermatologist with extensive experience in pediatric dermatology, acne, and allergy care.',
      rating: 4.8,
      consultations: 115,
      status: 'Verified',
    },
    {
      id: 'D-104',
      initials: 'MP',
      name: 'Dr. Marcus Patel',
      dept: 'Pediatrics',
      license: 'GMC-55320',
      council: 'Gujarat Medical Council',
      qualifications: 'MBBS, DCH, MD (Pediatrics)',
      passedOutYear: 2014,
      experience: 11,
      fee: 550,
      languages: 'English, Gujarati, Hindi',
      email: 'marcus.patel@telemedicare.com',
      phone: '+91 98250 55320',
      bio: 'Pediatric consultant focused on childhood immunizations, nutrition, and acute fever management.',
      rating: 4.6,
      consultations: 98,
      status: 'Verified',
    },
    {
      id: 'D-105',
      initials: 'LK',
      name: 'Dr. Lisa Kumar',
      dept: 'Neurology',
      license: 'KMC-31208',
      council: 'Karnataka Medical Council',
      qualifications: 'MBBS, MD, DM (Neurology)',
      passedOutYear: 2013,
      experience: 11,
      fee: 850,
      languages: 'English, Kannada, Tamil',
      email: 'lisa.kumar@telemedicare.com',
      phone: '+91 99012 31208',
      bio: 'Specialist in headache disorders, vertigo, and neuro-rehabilitation follow-ups.',
      rating: 4.5,
      consultations: 72,
      status: 'Verified',
    },
  ]);

  const [patientsRegistry, setPatientsRegistry] = useState([
    {
      id: 'PAT-2841',
      initials: 'PK',
      name: 'Priya Kannan',
      email: 'patient@telemed.com',
      phone: '+91 98765 43210',
      age: 30,
      gender: 'Female',
      bloodGroup: 'B+',
      city: 'Chennai, TN',
      allergies: 'Penicillin',
      conditions: 'Mild Asthma',
      lastVisit: todayDate,
      appointmentsCount: 4,
      status: 'Active',
    },
    {
      id: 'PAT-1021',
      initials: 'SJ',
      name: 'Sarah Johnson',
      email: 'sarah.j@email.com',
      phone: '+91 98201 23456',
      age: 32,
      gender: 'Female',
      bloodGroup: 'O+',
      city: 'Bengaluru, KA',
      allergies: 'None reported',
      conditions: 'Hypertension Stage 1',
      lastVisit: todayDate,
      appointmentsCount: 6,
      status: 'Active',
    },
    {
      id: 'PAT-1045',
      initials: 'MC',
      name: 'Michael Chen',
      email: 'michael.c@email.com',
      phone: '+91 98112 87654',
      age: 45,
      gender: 'Male',
      bloodGroup: 'A+',
      city: 'New Delhi, DL',
      allergies: 'Sulfa Drugs',
      conditions: 'Type 2 Diabetes',
      lastVisit: '2026-11-28',
      appointmentsCount: 3,
      status: 'Pending Verification',
    },
    {
      id: 'PAT-1088',
      initials: 'PG',
      name: 'Priya Gupta',
      email: 'priya.gupta@email.com',
      phone: '+91 98765 12345',
      age: 28,
      gender: 'Female',
      bloodGroup: 'AB+',
      city: 'Mumbai, MH',
      allergies: 'Dust Mites',
      conditions: 'Arrhythmia Evaluation',
      lastVisit: todayDate,
      appointmentsCount: 2,
      status: 'Active',
    },
    {
      id: 'PAT-1099',
      initials: 'PL',
      name: 'Priya Lopez',
      email: 'priya.lopez@email.com',
      phone: '+91 97110 44901',
      age: 36,
      gender: 'Female',
      bloodGroup: 'O-',
      city: 'Hyderabad, TS',
      allergies: 'None reported',
      conditions: 'None',
      lastVisit: '2026-10-18',
      appointmentsCount: 1,
      status: 'Suspended',
    },
  ]);

  const [adminAppointments, setAdminAppointments] = useState(() => {
    const base = [
      {
        id: 'APT-901',
        patientName: 'Priya Kannan',
        patientId: 'PAT-2841',
        doctorName: 'Dr. Rajesh Sharma',
        speciality: 'General Medicine',
        date: todayDate,
        startTime: '09:30',
        endTime: '10:00',
        mode: 'Video',
        fee: 400,
        status: 'Completed',
        notes: 'Routine viral fever follow-up',
      },
      {
        id: 'APT-902',
        patientName: 'Sarah Johnson',
        patientId: 'PAT-1021',
        doctorName: 'Dr. Emily Carter',
        speciality: 'Cardiology',
        date: todayDate,
        startTime: '11:00',
        endTime: '11:30',
        mode: 'Video',
        fee: 800,
        status: 'In Progress',
        notes: 'Blood pressure & medication review',
      },
      {
        id: 'APT-903',
        patientName: 'Priya Gupta',
        patientId: 'PAT-1088',
        doctorName: 'Dr. Ananya Iyer',
        speciality: 'Dermatology',
        date: todayDate,
        startTime: '14:00',
        endTime: '14:30',
        mode: 'Video',
        fee: 699,
        status: 'Confirmed',
        notes: 'Skin allergy consultation',
      },
      {
        id: 'APT-904',
        patientName: 'Michael Chen',
        patientId: 'PAT-1045',
        doctorName: 'Dr. Marcus Patel',
        speciality: 'Pediatrics',
        date: todayDate,
        startTime: '16:30',
        endTime: '17:00',
        mode: 'Audio',
        fee: 550,
        status: 'Confirmed',
        notes: 'Pediatric immunization guidance',
      },
    ];
    try {
      const demo = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      if (Array.isArray(demo) && demo.length > 0) {
        const mappedDemo = demo.map((a) => ({
          id: a.id,
          patientName: 'Priya Kannan',
          patientId: 'PAT-2841',
          doctorName: a.doctor?.user?.full_name || 'Dr. Rajesh Sharma',
          speciality: a.doctor?.speciality?.name || 'General Medicine',
          date: a.appointment_date || todayDate,
          startTime: a.start_time || '12:00',
          endTime: a.end_time || '12:30',
          mode: 'Video',
          fee: a.fee || 400,
          status: a.status === 'cancelled' ? 'Cancelled' : a.status === 'completed' ? 'Completed' : 'Confirmed',
          notes: a.ai_intake_summary || 'Patient portal booking',
        }));
        return [...mappedDemo, ...base];
      }
    } catch {
      // Ignore storage error
    }
    return base;
  });

  // Search / Filter / Modal States
  const [doctorSearch, setDoctorSearch] = useState('');
  const doctorSearchInputRef = useRef(null);
  const [doctorStatusFilter, setDoctorStatusFilter] = useState('All');
  const [selectedDoctorDetail, setSelectedDoctorDetail] = useState(null);

  const [patientSearch, setPatientSearch] = useState('');
  const [patientStatusFilter, setPatientStatusFilter] = useState('All');
  const [selectedPatientDetail, setSelectedPatientDetail] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [userEditForm, setUserEditForm] = useState({ name: '', email: '', role: 'Patient' });
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [newPatientForm, setNewPatientForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Female',
    bloodGroup: 'O+',
    city: '',
    allergies: '',
    conditions: '',
  });

  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState('All');
  const [selectedAppointmentDetail, setSelectedAppointmentDetail] = useState(null);
  const [showAddAppointmentModal, setShowAddAppointmentModal] = useState(false);
  const [newAptForm, setNewAptForm] = useState({
    patientName: 'Priya Kannan',
    doctorName: 'Dr. Rajesh Sharma',
    date: todayDate,
    startTime: '15:00',
    endTime: '15:30',
    mode: 'Video',
    notes: '',
  });

  const [transactions, setTransactions] = useState([
    { id: 'TXN-89210', patient: 'James Lee', doctor: 'Dr. Emily Carter', apt: '#4021', amount: '+₹120.00', status: 'Paid', date: 'Today, 08:45 AM' },
    { id: 'RF-55401', patient: 'Maria Gonzalez', doctor: 'Dr. Rajesh Sharma', apt: '#1189', amount: '-₹60.00', status: 'Refunded', date: 'Today, 08:20 AM' },
    { id: 'TXN-88993', patient: 'Robert Kim', doctor: 'Dr. Emily Carter', apt: '#4015', amount: '+₹95.00', status: 'Paid', date: 'Yesterday' },
    { id: 'TXN-88412', patient: 'Anita Lopez', doctor: 'Dr. Ananya Iyer', apt: '#3988', amount: '+₹150.00', status: 'Paid', date: 'Yesterday' },
  ]);

  const [complaints, setComplaints] = useState([
    { id: 'TKT-101', title: 'Slow video during consult', patient: 'Patient ID #2841', doctor: 'Dr. Carter', time: 'Opened 1h ago', priority: 'High', status: 'Open' },
    { id: 'TKT-102', title: 'Billing dispute / double charge', patient: 'Patient ID #1955', doctor: 'Dr. Sharma', time: 'Opened 1 day ago', priority: 'Medium', status: 'In Review' },
    { id: 'TKT-103', title: 'Audio delay on Chrome mobile', patient: 'Patient ID #3112', doctor: 'Dr. Iyer', time: 'Opened 2 days ago', priority: 'Low', status: 'Resolved' },
  ]);

  const [auditEvents, setAuditEvents] = useState([
    { text: 'Dr. Emily Rodriguez approved by Admin', time: 'Today, 08:45 AM', role: 'Superadmin' },
    { text: 'Refund processed for TXN-55401 by Finance', time: 'Today, 08:20 AM', role: 'Finance' },
    { text: 'User role updated: nurse_jane → Nurse', time: 'Yesterday, 05:12 PM', role: 'Admin' },
    { text: 'HIPAA & DPDP Act compliance audit report generated', time: '14 Nov, 10:00 AM', role: 'Security Bot' },
  ]);

  const [usersList, setUsersList] = useState([
    { id: 'USR-01', initials: 'JW', name: 'Jane Wilson', role: 'Admin', roleClass: 'bg-teal-100 text-teal-800', email: 'jane.wilson@telemedicare.com', status: 'Active', date: 'Sep 12, 2023' },
    { id: 'USR-02', initials: 'MK', name: 'Mike Chen', role: 'Doctor', roleClass: 'bg-sky-100 text-sky-800', email: 'mike.chen@telemedicare.com', status: 'Active', date: 'Aug 03, 2024' },
    { id: 'USR-03', initials: 'PL', name: 'Priya Lopez', role: 'Patient', roleClass: 'bg-slate-100 text-slate-700', email: 'priya.lopez@email.com', status: 'Suspended', date: 'Oct 01, 2024' },
    { id: 'USR-04', initials: 'DT', name: 'David Tan', role: 'Finance', roleClass: 'bg-purple-100 text-purple-800', email: 'david.tan@telemedicare.com', status: 'Active', date: 'Jul 19, 2024' },
    { id: 'USR-05', initials: 'PK', name: 'Priya Kannan', role: 'Patient', roleClass: 'bg-slate-100 text-slate-700', email: 'patient@telemed.com', status: 'Active', date: 'Nov 12, 2024' },
  ]);

  // Health Packages State
  const [healthPackages, setHealthPackages] = useState([
    { id: 'PKG-01', name: 'Full Body Checkup', icon: 'activity', tests: 72, price: 1499, originalPrice: 2500, category: 'Wellness', bookings: 342, status: 'Active' },
    { id: 'PKG-02', name: 'Diabetes Care', icon: 'heart', tests: 18, price: 799, originalPrice: 1200, category: 'Chronic', bookings: 215, status: 'Active' },
    { id: 'PKG-03', name: 'Heart Package', icon: 'zap', tests: 24, price: 2199, originalPrice: 3500, category: 'Cardiac', bookings: 189, status: 'Active' },
    { id: 'PKG-04', name: 'Thyroid Profile', icon: 'shield', tests: 8, price: 499, originalPrice: 900, category: 'Hormonal', bookings: 128, status: 'Inactive' },
    { id: 'PKG-05', name: 'Women\'s Health', icon: 'star', tests: 36, price: 1299, originalPrice: 2100, category: 'Wellness', bookings: 97, status: 'Active' },
  ]);
  const [showPackageEditor, setShowPackageEditor] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState(null);
  const [packageForm, setPackageForm] = useState({ name: '', category: 'Wellness', tests: 1, price: '', originalPrice: '' });

  // Doctor Performance State
  const [doctorPerformance] = useState([
    { id: 'D1', initials: 'EC', name: 'Dr. Emily Carter', dept: 'Cardiology', consultations: 142, rating: 4.9, revenue: 18540, responseTime: '8 min', status: 'Top Performer' },
    { id: 'D2', initials: 'RS', name: 'Dr. Rajesh Sharma', dept: 'Internal Medicine', consultations: 128, rating: 4.7, revenue: 15320, responseTime: '12 min', status: 'Active' },
    { id: 'D3', initials: 'AI', name: 'Dr. Ananya Iyer', dept: 'Dermatology', consultations: 115, rating: 4.8, revenue: 13750, responseTime: '10 min', status: 'Active' },
    { id: 'D4', initials: 'MP', name: 'Dr. Marcus Patel', dept: 'Pediatrics', consultations: 98, rating: 4.6, revenue: 11200, responseTime: '15 min', status: 'Active' },
    { id: 'D5', initials: 'LK', name: 'Dr. Lisa Kumar', dept: 'Neurology', consultations: 72, rating: 4.5, revenue: 9870, responseTime: '20 min', status: 'Needs Review' },
  ]);

  // Revenue Analytics
  const revenueData = [
    { month: 'Jun', amount: 32400, consultations: 680 },
    { month: 'Jul', amount: 38750, consultations: 812 },
    { month: 'Aug', amount: 35200, consultations: 738 },
    { month: 'Sep', amount: 41900, consultations: 879 },
    { month: 'Oct', amount: 44600, consultations: 936 },
    { month: 'Nov', amount: 48920, consultations: 1024 },
  ];
  const maxRevenue = Math.max(...revenueData.map(d => d.amount));

  // Handlers
  const handleApproveDoctor = (docId) => {
    const doc = pendingDoctors.find(d => d.id === docId);
    setPendingDoctors(pendingDoctors.filter(d => d.id !== docId));
    if (doc) {
      setAllDoctors((prev) => [
        {
          ...doc,
          status: 'Verified',
          rating: 5.0,
          consultations: 0,
        },
        ...prev,
      ]);
    }
    if (selectedDoctorDetail?.id === docId) setSelectedDoctorDetail(null);
    setAuditEvents([
      { text: `${doc ? doc.name : docId} approved by Admin`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

  const handleRejectDoctor = (docId) => {
    const doc = pendingDoctors.find(d => d.id === docId);
    setPendingDoctors(pendingDoctors.filter(d => d.id !== docId));
    if (doc) {
      setAllDoctors((prev) => [
        {
          ...doc,
          status: 'Rejected',
          rating: 0,
          consultations: 0,
        },
        ...prev,
      ]);
    }
    if (selectedDoctorDetail?.id === docId) setSelectedDoctorDetail(null);
    setAuditEvents([
      { text: `${doc ? doc.name : docId} application rejected`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

  const handleToggleDoctorStatus = (docId) => {
    setAllDoctors((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const nextStatus = d.status === 'Verified' ? 'Suspended' : 'Verified';
        setAuditEvents((logs) => [
          { text: `${d.name} status changed to ${nextStatus}`, time: 'Just now', role: 'Superadmin' },
          ...logs,
        ]);
        return { ...d, status: nextStatus };
      })
    );
  };

  const handleTogglePatientStatus = (patId, targetStatus = null) => {
    setPatientsRegistry((prev) =>
      prev.map((p) => {
        if (p.id !== patId) return p;
        const nextStatus = targetStatus || (p.status === 'Active' ? 'Suspended' : 'Active');
        setAuditEvents((logs) => [
          { text: `Patient ${p.name} (${p.id}) marked ${nextStatus}`, time: 'Just now', role: 'Admin' },
          ...logs,
        ]);
        return { ...p, status: nextStatus };
      })
    );
  };

  const handleCreatePatient = (e) => {
    e.preventDefault();
    const initials = newPatientForm.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'PT';
    const created = {
      id: `PAT-${Math.floor(3000 + Math.random() * 6999)}`,
      initials,
      name: newPatientForm.name.trim(),
      email: newPatientForm.email.trim(),
      phone: newPatientForm.phone.trim(),
      age: Number(newPatientForm.age) || 28,
      gender: newPatientForm.gender,
      bloodGroup: newPatientForm.bloodGroup,
      city: newPatientForm.city.trim() || 'India',
      allergies: newPatientForm.allergies.trim() || 'None reported',
      conditions: newPatientForm.conditions.trim() || 'None reported',
      lastVisit: todayDate,
      appointmentsCount: 0,
      status: 'Active',
    };
    setPatientsRegistry((prev) => [created, ...prev]);
    setAuditEvents((logs) => [
      { text: `Registered new patient ${created.name} (${created.id})`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
    setNewPatientForm({
      name: '',
      email: '',
      phone: '',
      age: '',
      gender: 'Female',
      bloodGroup: 'O+',
      city: '',
      allergies: '',
      conditions: '',
    });
    setShowAddPatientModal(false);
  };

  const handleUpdateAppointmentStatus = (aptId, nextStatus) => {
    setAdminAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: nextStatus } : a))
    );
    setAuditEvents((logs) => [
      { text: `Appointment ${aptId} updated to ${nextStatus}`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
  };

  const handleCreateAdminAppointment = (e) => {
    e.preventDefault();
    const pat = patientsRegistry.find((p) => p.name === newAptForm.patientName);
    const doc = allDoctors.find((d) => d.name === newAptForm.doctorName) || allDoctors[0];
    const created = {
      id: `APT-${Math.floor(1000 + Math.random() * 8999)}`,
      patientName: newAptForm.patientName,
      patientId: pat?.id || 'PAT-NEW',
      doctorName: doc?.name || newAptForm.doctorName,
      speciality: doc?.dept || 'General Medicine',
      date: newAptForm.date,
      startTime: newAptForm.startTime,
      endTime: newAptForm.endTime,
      mode: newAptForm.mode,
      fee: doc?.fee || 500,
      status: 'Confirmed',
      notes: newAptForm.notes.trim() || 'Scheduled by Admin Desk',
    };
    setAdminAppointments((prev) => [created, ...prev]);
    setAuditEvents((logs) => [
      { text: `Scheduled appointment ${created.id} (${created.patientName} with ${created.doctorName})`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
    setShowAddAppointmentModal(false);
  };

  const todaysAppointments = useMemo(
    () => adminAppointments.filter((a) => a.date === todayDate),
    [adminAppointments, todayDate]
  );

  const filteredAllDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase();
    return allDoctors.filter((d) => {
      const matchStatus = doctorStatusFilter === 'All' || d.status === doctorStatusFilter;
      const matchQuery =
        !q ||
        [d.name, d.dept, d.license, d.council, d.qualifications].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [allDoctors, doctorSearch, doctorStatusFilter]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return patientsRegistry.filter((p) => {
      const matchStatus = patientStatusFilter === 'All' || p.status === patientStatusFilter;
      const matchQuery =
        !q ||
        [p.name, p.id, p.email, p.phone, p.city, p.conditions].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [patientsRegistry, patientSearch, patientStatusFilter]);

  const filteredAppointments = useMemo(() => {
    const q = appointmentSearch.trim().toLowerCase();
    return adminAppointments.filter((a) => {
      const matchStatus =
        appointmentStatusFilter === 'All' ||
        (appointmentStatusFilter === 'Today' && a.date === todayDate) ||
        a.status === appointmentStatusFilter;
      const matchQuery =
        !q ||
        [a.id, a.patientName, a.patientId, a.doctorName, a.speciality, a.notes].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [adminAppointments, appointmentSearch, appointmentStatusFilter, todayDate]);

  const handleToggleUserStatus = (userId) => {
    setUsersList(usersList.map(u => {
      if (u.id === userId) {
        const newStatus = u.status === 'Active' ? 'Suspended' : 'Active';
        return { ...u, status: newStatus };
      }
      return u;
    }));
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 3000);
  };

  const handleTogglePackage = (pkgId) => {
    setHealthPackages(healthPackages.map(p =>
      p.id === pkgId ? { ...p, status: p.status === 'Active' ? 'Inactive' : 'Active' } : p
    ));
  };

  const openUserEditor = (user) => {
    setEditingUser(user);
    setUserEditForm({ name: user.name, email: user.email, role: user.role });
  };

  const handleSaveUser = (event) => {
    event.preventDefault();
    if (!editingUser) return;
    const roleClasses = { Admin: 'bg-teal-100 text-teal-800', Doctor: 'bg-sky-100 text-sky-800', Patient: 'bg-slate-100 text-slate-700', Finance: 'bg-purple-100 text-purple-800' };
    setUsersList((items) => items.map((item) => item.id === editingUser.id ? {
      ...item, ...userEditForm, initials: userEditForm.name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(), roleClass: roleClasses[userEditForm.role] || roleClasses.Patient,
    } : item));
    setEditingUser(null);
  };

  const openPackageEditor = (pkg = null) => {
    setEditingPackageId(pkg?.id || null);
    setPackageForm(pkg ? { name: pkg.name, category: pkg.category, tests: pkg.tests, price: String(pkg.price), originalPrice: String(pkg.originalPrice) } : { name: '', category: 'Wellness', tests: 1, price: '', originalPrice: '' });
    setShowPackageEditor(true);
  };

  const handleSavePackage = (event) => {
    event.preventDefault();
    const updated = { name: packageForm.name.trim(), category: packageForm.category.trim(), tests: Number(packageForm.tests), price: Number(packageForm.price), originalPrice: Number(packageForm.originalPrice) };
    if (!updated.name || !updated.price || !updated.originalPrice) return;
    if (editingPackageId) setHealthPackages((items) => items.map((pkg) => pkg.id === editingPackageId ? { ...pkg, ...updated } : pkg));
    else setHealthPackages((items) => [...items, { id: `PKG-${Date.now()}`, icon: 'activity', bookings: 0, status: 'Active', ...updated }]);
    setShowPackageEditor(false);
  };

  const pendingCmchisCount = cmchisCards.filter((c) => c.verification_status === 'pending').length;

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Doctors', icon: Stethoscope },
    { name: 'Patients', icon: Users },
    { name: 'CMCHIS Verification', icon: CreditCard, badge: pendingCmchisCount > 0 ? pendingCmchisCount : null },
    { name: 'Appointments', icon: Calendar },
    { name: 'Payments & Refunds', icon: CreditCard },
    { name: 'Complaints & Support', icon: MessageSquare, badge: complaints.filter(c => c.status !== 'Resolved').length },
    { name: 'Audit Logs', icon: FileCheck2 },
    { name: 'User Management', icon: UserCog },
    { name: 'Health Packages', icon: Package },
    { name: 'Revenue Analytics', icon: BarChart2 },
    { name: 'Doctor Performance', icon: Star },
  ];

  const bottomNavItems = [
    { name: 'Settings', icon: Settings },
  ];

  // ── Reusable Toggle Switch ──────────────────────────────────────────────
  const ToggleSwitch = ({ checked, onChange, label, description }) => (
    <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer hover:bg-slate-100 transition-colors">
      <div>
        <span className="text-xs font-bold text-slate-800 block">{label}</span>
        {description && <span className="text-[10px] text-slate-500">{description}</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${checked ? 'bg-teal-600' : 'bg-slate-300'}`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-1'}`}
        />
      </button>
    </label>
  );

  return (
    <div className="bg-[#eef2f6] text-slate-800 font-sans p-3 sm:p-5 antialiased h-screen overflow-hidden flex flex-col">
      <div className="max-w-[1400px] w-full flex-1 min-h-0 mx-auto bg-white rounded-[24px] shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">

        {/* ── Top Navbar ───────────────────────────────────────────────── */}
        <header className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between bg-white z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-teal-700 flex items-center justify-center text-white shadow-sm">
              <Activity className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">TeleMediCare</h1>
              <p className="text-[11px] text-slate-400 font-medium">Admin Dashboard</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button aria-label="Search doctors" title="Search doctors" onClick={() => { setActiveNav('Doctors'); window.setTimeout(() => doctorSearchInputRef.current?.focus(), 0); }} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <Search className="w-4 h-4 text-slate-400" />
            </button>
            <div className="relative">
              <button aria-label="Open support alerts" title="Open support alerts" onClick={() => setActiveNav('Complaints & Support')} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
                <Bell className="w-4 h-4 text-slate-400" />
              </button>
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500"></span>
            </div>

            <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-teal-700 flex items-center justify-center text-xs font-bold text-white">
                SC
              </div>
              <div className="text-xs leading-tight">
                <span className="text-[11px] text-slate-400 block">Admin</span>
                <span className="font-bold text-slate-900 flex items-center gap-0.5">
                  Sarah Chen <ChevronRight className="w-3 h-3 text-slate-400" />
                </span>
              </div>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Live
              </span>
            </div>
          </div>
        </header>

        {/* ── Body Layout ──────────────────────────────────────────────── */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── Left Dark Teal Sidebar ─────────────────────────────────── */}
          <aside className="w-56 bg-teal-700 text-white flex flex-col justify-between py-5 px-3 flex-shrink-0 h-full overflow-hidden">
            <div>
              <div className="px-1 mb-5">
                <p className="text-[9px] font-bold uppercase tracking-widest text-teal-300 mb-3">Main Menu</p>
              </div>
              <nav className="space-y-0.5">
                {navItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.name;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveNav(item.name)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-white/20 text-white shadow-sm'
                          : 'text-teal-100/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span>{item.name}</span>
                      </div>
                      {item.badge > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[9px] font-bold leading-none">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-teal-600 my-4"></div>

              <nav className="space-y-0.5">
                {bottomNavItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.name;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveNav(item.name)}
                      className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-white/20 text-white shadow-sm'
                          : 'text-teal-100/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-teal-600">
              <button
                onClick={onLogout}
                className="w-full flex items-center space-x-2.5 text-teal-200 hover:text-white hover:bg-white/10 text-xs font-semibold px-3 py-2.5 rounded-xl transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          {/* ── Right Main Content ─────────────────────────────────────── */}
          <main className="flex-1 min-h-0 bg-[#f4f7fa] p-6 lg:p-7 space-y-5 overflow-y-auto">

            {/* ══════════════════════════════════════════════════════════
                1. DASHBOARD OVERVIEW
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Dashboard' && (
              <>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Monitor platform activity and manage telemedicine operations</p>
                </div>

                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Total Doctors',
                      value: String(allDoctors.length + pendingDoctors.length),
                      sub: `${allDoctors.filter(d => d.status === 'Verified').length} verified • ${pendingDoctors.length} pending`,
                      Icon: Stethoscope,
                      color: 'teal',
                      onClick: () => setActiveNav('Doctors'),
                    },
                    {
                      label: 'Total Patients',
                      value: String(patientsRegistry.length),
                      sub: `${patientsRegistry.filter(p => p.status === 'Active').length} active accounts`,
                      Icon: Users,
                      color: 'teal',
                      onClick: () => setActiveNav('Patients'),
                    },
                    {
                      label: 'Appointments Today',
                      value: String(todaysAppointments.length),
                      sub: `${todaysAppointments.filter(a => a.status === 'Completed').length} completed • ${todaysAppointments.filter(a => a.status === 'In Progress').length} ongoing`,
                      Icon: Calendar,
                      color: 'teal',
                      onClick: () => setActiveNav('Appointments'),
                    },
                    {
                      label: 'Revenue (MTD)',
                      value: '₹48,920',
                      sub: '↑ 6.2% vs last month',
                      Icon: IndianRupee,
                      color: 'emerald',
                      onClick: () => setActiveNav('Revenue Analytics'),
                    },
                  ].map((card, i) => (
                    <div
                      key={i}
                      onClick={card.onClick}
                      className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm cursor-pointer hover:border-teal-300 transition-colors"
                    >
                      <div className={`flex items-center space-x-2 ${card.color === 'emerald' ? 'text-emerald-600' : 'text-teal-700'}`}>
                        <div className={`p-2 rounded-xl ${card.color === 'emerald' ? 'bg-emerald-50' : 'bg-teal-50'}`}>
                          <card.Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-600">{card.label}</span>
                      </div>
                      <span className="text-2xl font-black text-slate-900 block mt-2">{card.value}</span>
                      <span className={`text-[10px] font-bold block mt-1 ${card.color === 'emerald' ? 'text-emerald-600' : 'text-teal-700'}`}>{card.sub}</span>
                    </div>
                  ))}
                </div>

                {/* Today's Appointments Overview Panel */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-teal-700" />
                        <span>Today&apos;s Appointments ({todaysAppointments.length})</span>
                      </h3>
                      <p className="text-[10px] text-slate-400">Live consultations scheduled for {todayDate}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowAddAppointmentModal(true)}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Appointment</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveNav('Appointments')}
                        className="text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        Manage all →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {todaysAppointments.slice(0, 4).map((apt) => (
                      <div key={apt.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-xs text-slate-900 truncate">{apt.patientName}</span>
                            <span className="text-[10px] text-slate-400">({apt.patientId})</span>
                          </div>
                          <p className="text-[11px] text-teal-700 font-semibold truncate">
                            {apt.doctorName} • {apt.speciality}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {apt.startTime} - {apt.endTime} • {apt.mode} • ₹{apt.fee}
                          </p>
                        </div>
                        <div className="flex flex-col items-end space-y-1.5 flex-shrink-0">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            apt.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                            apt.status === 'In Progress' ? 'bg-sky-100 text-sky-800' :
                            apt.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-teal-100 text-teal-800'
                          }`}>{apt.status}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedAppointmentDetail(apt)}
                            className="text-[10px] font-bold text-teal-700 hover:underline"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2-Column Split */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Left Column */}
                  <div className="space-y-5">
                    {/* Verify Doctors */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold text-slate-900">Verify Doctors — Pending Approval</h3>
                          <p className="text-[10px] text-slate-400">Review complete credentials and approve new doctor applications</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 flex-shrink-0">
                          {pendingDoctors.length} Pending
                        </span>
                      </div>
                      {pendingDoctors.length === 0 && (
                        <div className="text-center py-5 text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-100">
                          <Check className="w-6 h-6 mx-auto mb-1 text-emerald-500" />
                          All pending doctor applications have been reviewed.
                        </div>
                      )}
                      <div className="space-y-2.5">
                        {pendingDoctors.slice(0, 3).map(doc => (
                          <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-center space-x-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                                  {doc.initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-xs text-slate-900 leading-tight">{doc.name}</span>
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800">{doc.status}</span>
                                  </div>
                                  <span className="text-[11px] font-semibold text-teal-700 block">
                                    {doc.dept} • {doc.qualifications} (Passed out {doc.passedOutYear})
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center space-x-1.5 flex-shrink-0">
                                <button onClick={() => setSelectedDoctorDetail(doc)} className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-[11px] font-bold flex items-center space-x-1">
                                  <Eye className="w-3 h-3" />
                                  <span>Details</span>
                                </button>
                                <button onClick={() => handleApproveDoctor(doc.id)} className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold shadow-sm">Approve</button>
                                <button onClick={() => handleRejectDoctor(doc.id)} className="px-2.5 py-1 border border-slate-200 hover:bg-red-50 hover:text-red-700 text-slate-700 rounded-lg text-[11px] font-bold">Reject</button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                              <div className="flex items-center space-x-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                                <span>License: <strong className="text-slate-800">{doc.license}</strong> ({doc.council})</span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <Award className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                                <span>Experience: <strong className="text-slate-800">{doc.experience} yrs</strong></span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                <span className="truncate">{doc.email}</span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                <span>{doc.phone}</span>
                              </div>
                              <div className="flex items-center space-x-1.5 sm:col-span-2 text-slate-500">
                                <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                <span>Languages: <strong className="text-slate-700">{doc.languages}</strong> • {doc.time}</span>
                              </div>
                            </div>

                            {doc.bio && (
                              <p className="text-[11px] text-slate-600 leading-relaxed bg-white/80 px-2.5 py-1.5 rounded-lg border border-slate-100">
                                <span className="font-semibold text-slate-700">Clinical Bio: </span>{doc.bio}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setActiveNav('Doctors')} className="text-[10px] font-bold text-teal-700 hover:underline block pt-1">
                        View all {pendingDoctors.length} pending →
                      </button>
                    </div>

                    {/* Complaints & Support */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900">Complaints & Support</h3>
                        <p className="text-[10px] text-slate-400">Open tickets • {complaints.filter(c => c.status !== 'Resolved').length} unresolved</p>
                      </div>
                      <div className="space-y-2">
                        {complaints.map(c => (
                          <div key={c.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                            <div className="flex items-center space-x-2">
                              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                              <div>
                                <span className="font-bold text-slate-900 block">{c.title}</span>
                                <span className="text-[10px] text-slate-400 block">{c.patient} • {c.time}</span>
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              c.priority === 'High' ? 'bg-red-100 text-red-800' :
                              c.priority === 'Medium' ? 'bg-amber-100 text-amber-800' :
                              'bg-slate-100 text-slate-600'
                            }`}>{c.priority}</span>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setActiveNav('Complaints & Support')} className="text-[10px] font-bold text-teal-700 hover:underline block pt-1">
                        Go to Support Inbox →
                      </button>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-5">
                    {/* Payments & Refunds */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900">Payments & Refunds</h3>
                        <p className="text-[10px] text-slate-400">Recent transactions</p>
                      </div>
                      <div className="space-y-2">
                        {transactions.slice(0, 3).map((t, idx) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold text-slate-800 block text-[11px]">{t.id}</span>
                              <span className="text-[10px] text-slate-400 block">Patient: {t.patient} • Apt {t.apt}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`font-black text-xs ${t.amount.startsWith('+') ? 'text-emerald-700' : 'text-red-600'}`}>{t.amount}</span>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${t.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{t.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setActiveNav('Payments & Refunds')} className="text-[10px] font-bold text-teal-700 hover:underline block pt-1">
                        View all payments →
                      </button>
                    </div>

                    {/* Audit Logs */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900">Audit Logs</h3>
                        <p className="text-[10px] text-slate-400">Recent platform security activity</p>
                      </div>
                      <div className="space-y-2">
                        {auditEvents.slice(0, 4).map((a, idx) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start space-x-2 text-xs">
                            <ShieldCheck className="w-4 h-4 text-teal-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <span className="text-slate-800 block text-[11px] font-medium">{a.text}</span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">{a.time} • By: {a.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setActiveNav('Audit Logs')} className="text-[10px] font-bold text-teal-700 hover:underline block pt-1">
                        View full audit log →
                      </button>
                    </div>
                  </div>
                </div>

                {/* User Management Table */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">User Management</h3>
                    <p className="text-[10px] text-slate-400">Manage users, roles, and permissions</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">User</th>
                          <th className="pb-2 font-bold">Role</th>
                          <th className="pb-2 font-bold">Email</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 font-bold">Date</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {usersList.slice(0, 4).map(u => (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="py-2.5 flex items-center space-x-2">
                              <div className="w-7 h-7 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center">{u.initials}</div>
                              <span className="font-bold text-slate-900">{u.name}</span>
                            </td>
                            <td className="py-2.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.roleClass}`}>{u.role}</span>
                            </td>
                            <td className="py-2.5 text-slate-500">{u.email}</td>
                            <td className="py-2.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{u.status}</span>
                            </td>
                            <td className="py-2.5 text-slate-400">{u.date}</td>
                            <td className="py-2.5 text-right">
                              <button onClick={() => handleToggleUserStatus(u.id)} className="text-[10px] font-bold text-teal-700 hover:underline">
                                {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* ══════════════════════════════════════════════════════════
                2. DOCTORS TAB (Pending Details + All Platform Doctors)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Doctors' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Stethoscope className="w-5 h-5 text-teal-700" />
                      <span>Doctor Verification & Clinical Roster</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Inspect credentials, approve new physicians, and manage all doctors on the platform</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {/* Pending Applications with full details */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase">Pending Applications ({pendingDoctors.length})</h3>
                  {pendingDoctors.length === 0 && (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      <Check className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                      All pending applications have been reviewed.
                    </div>
                  )}
                  <div className="space-y-3">
                    {pendingDoctors.map(doc => (
                      <div key={doc.id} className="p-4 bg-slate-50 border border-slate-200/70 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start space-x-3">
                            <div className="w-11 h-11 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">{doc.initials}</div>
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">{doc.name}</span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">{doc.status}</span>
                                <span className="text-[10px] text-slate-400">• {doc.time}</span>
                              </div>
                              <span className="text-xs text-teal-700 font-semibold block">
                                {doc.dept} • {doc.qualifications} • Passed Out: {doc.passedOutYear}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 self-end sm:self-start">
                            <button onClick={() => setSelectedDoctorDetail(doc)} className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1">
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Details</span>
                            </button>
                            <button onClick={() => handleApproveDoctor(doc.id)} className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm">Approve Doctor</button>
                            <button onClick={() => handleRejectDoctor(doc.id)} className="px-3.5 py-1.5 border border-slate-300 hover:bg-red-50 hover:text-red-700 text-slate-700 rounded-xl text-xs font-bold">Reject</button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/60">
                          <div className="flex items-center space-x-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>License: <strong className="text-slate-900">{doc.license}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <FileCheck2 className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>Council: <strong className="text-slate-900">{doc.council}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Award className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>Experience: <strong className="text-slate-900">{doc.experience} yrs</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{doc.email}</span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>{doc.phone}</span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>Languages: <strong className="text-slate-800">{doc.languages}</strong></span>
                          </div>
                        </div>

                        {doc.bio && (
                          <div className="text-xs text-slate-600 bg-white/90 px-3 py-2 rounded-xl border border-slate-200/60 leading-relaxed">
                            <span className="font-bold text-slate-800">Clinical Bio: </span>{doc.bio}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* All Platform Doctors Directory */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 uppercase">All Doctors on Platform ({filteredAllDoctors.length})</h3>
                      <p className="text-[11px] text-slate-400">Complete roster of verified, suspended, and reviewed physicians</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                        <input
                          ref={doctorSearchInputRef}
                          type="text"
                          value={doctorSearch}
                          onChange={(e) => setDoctorSearch(e.target.value)}
                          placeholder="Search doctor, specialty, license..."
                          className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                      <select
                        value={doctorStatusFilter}
                        onChange={(e) => setDoctorStatusFilter(e.target.value)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                      >
                        <option value="All">All Status</option>
                        <option value="Verified">Verified</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Doctor</th>
                          <th className="pb-2 font-bold">Specialty & Qualifications</th>
                          <th className="pb-2 font-bold">License</th>
                          <th className="pb-2 font-bold">Fee (₹)</th>
                          <th className="pb-2 font-bold">Consults / Rating</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredAllDoctors.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0">{doc.initials}</div>
                                <div>
                                  <span className="font-bold text-slate-900 block">{doc.name}</span>
                                  <span className="text-[10px] text-slate-400">{doc.email}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-semibold text-teal-800 block">{doc.dept}</span>
                              <span className="text-[10px] text-slate-500">{doc.qualifications} • {doc.experience} yrs</span>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-bold text-slate-700 block">{doc.license}</span>
                              <span className="text-[10px] text-slate-400">{doc.council}</span>
                            </td>
                            <td className="py-3 pr-3 font-black text-slate-900">₹{doc.fee}</td>
                            <td className="py-3 pr-3 text-slate-600">
                              <span className="font-bold">{doc.consultations}</span> • {doc.rating ? `${doc.rating}★` : 'New'}
                            </td>
                            <td className="py-3 pr-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                doc.status === 'Verified' ? 'bg-emerald-100 text-emerald-800' :
                                doc.status === 'Suspended' ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                              }`}>{doc.status}</span>
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              <button onClick={() => setSelectedDoctorDetail(doc)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">
                                Details
                              </button>
                              {doc.status !== 'Rejected' && (
                                <button
                                  onClick={() => handleToggleDoctorStatus(doc.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    doc.status === 'Verified'
                                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                >
                                  {doc.status === 'Verified' ? 'Suspend' : 'Activate'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                3. PATIENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Patients' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Users className="w-5 h-5 text-teal-700" />
                      <span>Registered Patients Registry</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{patientsRegistry.length} registered patient accounts under DPDP Act privacy guidelines</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowAddPatientModal(true)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Patient</span>
                    </button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Active Patients', value: String(patientsRegistry.filter(p => p.status === 'Active').length), color: 'teal' },
                    { label: 'Pending ID Verification', value: String(patientsRegistry.filter(p => p.status === 'Pending Verification').length), color: 'amber' },
                    { label: 'Suspended', value: String(patientsRegistry.filter(p => p.status === 'Suspended').length), color: 'red' },
                  ].map((s, i) => (
                    <div key={i} className="p-4 rounded-2xl border bg-white shadow-sm">
                      <span className={`text-[10px] font-bold block uppercase ${s.color === 'teal' ? 'text-teal-700' : s.color === 'amber' ? 'text-amber-700' : 'text-red-700'}`}>{s.label}</span>
                      <span className={`text-3xl font-black block mt-1 ${s.color === 'teal' ? 'text-teal-800' : s.color === 'amber' ? 'text-amber-800' : 'text-red-800'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        placeholder="Search by patient name, ID, phone, condition..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['All', 'Active', 'Pending Verification', 'Suspended'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setPatientStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            patientStatusFilter === st
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Patient</th>
                          <th className="pb-2 font-bold">Contact</th>
                          <th className="pb-2 font-bold">Age / Blood</th>
                          <th className="pb-2 font-bold">Conditions</th>
                          <th className="pb-2 font-bold">Visits</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPatients.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0">{p.initials}</div>
                                <div>
                                  <span className="font-bold text-slate-900 block">{p.name}</span>
                                  <span className="text-[10px] text-slate-400">{p.id} • {p.city}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-slate-600">
                              <span className="block">{p.phone}</span>
                              <span className="text-[10px] text-slate-400">{p.email}</span>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-semibold text-slate-800 block">{p.age} yrs • {p.gender}</span>
                              <span className="text-[10px] font-bold text-rose-700">Blood: {p.bloodGroup}</span>
                            </td>
                            <td className="py-3 pr-3 text-slate-600">{p.conditions}</td>
                            <td className="py-3 pr-3 font-bold text-slate-800">{p.appointmentsCount}</td>
                            <td className="py-3 pr-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                                p.status === 'Pending Verification' ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                              }`}>{p.status}</span>
                            </td>
                            <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                              <button onClick={() => setSelectedPatientDetail(p)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">
                                View
                              </button>
                              {p.status === 'Pending Verification' && (
                                <button onClick={() => handleTogglePatientStatus(p.id, 'Active')} className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold">
                                  Verify
                                </button>
                              )}
                              <button
                                onClick={() => handleTogglePatientStatus(p.id)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                  p.status === 'Active' ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {p.status === 'Active' ? 'Suspend' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                CMCHIS CARD VERIFICATION TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'CMCHIS Verification' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <CreditCard className="w-5 h-5 text-teal-700" />
                      <span>CMCHIS Health Insurance Card Verification</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Review patient-uploaded CMCHIS cards, preview uploaded documents, and verify or reject with a reason
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={loadAdminCmchis}
                      className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav('Dashboard')}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      ← Back
                    </button>
                  </div>
                </div>

                {cmchisNotice && (
                  <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{cmchisNotice}</span>
                  </div>
                )}
                {cmchisError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{cmchisError}</span>
                  </div>
                )}

                <div className="flex gap-2">
                  {['all', 'pending', 'verified', 'rejected'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCmchisFilter(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${
                        cmchisFilter === st
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {cmchisCards.filter((c) => cmchisFilter === 'all' || c.verification_status === cmchisFilter).length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                    No CMCHIS health insurance cards found for this filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {cmchisCards
                      .filter((c) => cmchisFilter === 'all' || c.verification_status === cmchisFilter)
                      .map((card) => (
                        <div key={card.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider block">
                                {card.scheme_name || 'CMCHIS'}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900">{card.cardholder_name}</h3>
                              <p className="text-[11px] text-slate-500">
                                Patient: {card.patient_name || card.cardholder_name} • Masked Card: <strong className="font-mono text-slate-800">{card.card_number_masked}</strong>
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                card.verification_status === 'verified'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : card.verification_status === 'rejected'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {card.verification_status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div>
                              <span className="text-slate-400 block">Family Card No.</span>
                              <span className="font-mono font-semibold text-slate-700">{card.family_card_number_masked || '—'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Uploaded / Expiry</span>
                              <span className="font-semibold text-slate-700">
                                {new Date(card.updated_at || card.created_at).toLocaleDateString()}
                                {card.expiry_date ? ` • Exp ${card.expiry_date}` : ''}
                              </span>
                            </div>
                          </div>

                          {card.rejection_reason && (
                            <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                              <strong>Rejection Reason:</strong> {card.rejection_reason}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleOpenCmchisPreview(card)}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5"
                            >
                              <Eye className="w-3.5 h-3.5 text-teal-700" />
                              <span>View Uploaded Card</span>
                            </button>

                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleVerifyCmchis(card)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Verify</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCmchisRejectTarget(card);
                                  setCmchisRejectReason(card.rejection_reason || '');
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center space-x-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                4. APPOINTMENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Appointments' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Calendar className="w-5 h-5 text-teal-700" />
                      <span>Today&apos;s & Platform Appointments</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage today&apos;s consultations, patient bookings, and live visit statuses</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAppointmentModal(true)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Schedule Appointment</span>
                    </button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Today', value: String(todaysAppointments.length), color: 'teal' },
                    { label: 'Completed', value: String(adminAppointments.filter(a => a.status === 'Completed').length), color: 'emerald' },
                    { label: 'Confirmed / Ongoing', value: String(adminAppointments.filter(a => ['Confirmed', 'In Progress'].includes(a.status)).length), color: 'sky' },
                    { label: 'Cancelled', value: String(adminAppointments.filter(a => a.status === 'Cancelled').length), color: 'red' },
                  ].map((s, i) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">{s.label}</span>
                      <span className={`text-2xl font-black block mt-0.5 ${s.color === 'teal' ? 'text-teal-700' : s.color === 'emerald' ? 'text-emerald-700' : s.color === 'sky' ? 'text-sky-700' : 'text-red-700'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={appointmentSearch}
                        onChange={(e) => setAppointmentSearch(e.target.value)}
                        placeholder="Search by ID, patient, doctor, specialty..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['All', 'Today', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAppointmentStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            appointmentStatusFilter === st
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {filteredAppointments.map((apt) => (
                      <div key={apt.id} className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-slate-500">{apt.id}</span>
                            <span className="font-bold text-xs text-slate-900">{apt.patientName}</span>
                            <span className="text-[10px] text-slate-400">({apt.patientId})</span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              apt.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                              apt.status === 'In Progress' ? 'bg-sky-100 text-sky-800' :
                              apt.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                              'bg-teal-100 text-teal-800'
                            }`}>{apt.status}</span>
                          </div>
                          <p className="text-xs font-semibold text-teal-700">
                            {apt.doctorName} • {apt.speciality}
                          </p>
                          <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3">
                            <span>{apt.date}</span>
                            <span>{apt.startTime} - {apt.endTime}</span>
                            <span>Mode: {apt.mode}</span>
                            <span className="font-bold text-slate-800">Fee: ₹{apt.fee}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => setSelectedAppointmentDetail(apt)}
                            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                          >
                            View Details
                          </button>
                          {['Confirmed', 'In Progress'].includes(apt.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateAppointmentStatus(apt.id, 'Completed')}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateAppointmentStatus(apt.id, 'Cancelled')}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                5. PAYMENTS & REFUNDS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Payments & Refunds' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <CreditCard className="w-5 h-5 text-teal-700" />
                      <span>Payments, Settlements & Refunds</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Platform financial settlement logs and escrow payouts</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {transactions.map(t => (
                    <div key={t.id} className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-bold text-xs text-slate-900 block">{t.id} — {t.patient}</span>
                        <span className="text-[10px] text-slate-400">Doctor: {t.doctor} • Apt: {t.apt} • {t.date}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`text-xs font-black ${t.amount.startsWith('+') ? 'text-emerald-700' : 'text-red-600'}`}>{t.amount}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{t.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                6. COMPLAINTS & SUPPORT TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Complaints & Support' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <MessageSquare className="w-5 h-5 text-teal-700" />
                      <span>Complaints & Support Inbox</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{complaints.filter(c => c.status !== 'Resolved').length} open tickets requiring attention</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {complaints.map(c => (
                    <div key={c.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <AlertCircle className={`w-5 h-5 flex-shrink-0 ${c.priority === 'High' ? 'text-red-500' : c.priority === 'Medium' ? 'text-amber-500' : 'text-slate-400'}`} />
                        <div>
                          <span className="font-bold text-slate-900 block">{c.id}: {c.title}</span>
                          <span className="text-[10px] text-slate-500">{c.patient} • Doctor: {c.doctor} • {c.time}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          c.status === 'Open' ? 'bg-red-100 text-red-800' :
                          c.status === 'In Review' ? 'bg-amber-100 text-amber-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>{c.status}</span>
                        {c.status !== 'Resolved' && (
                          <button onClick={() => { setComplaints((items) => items.map((item) => item.id === c.id ? { ...item, status: 'Resolved' } : item)); setAuditEvents((items) => [{ text: `Support ticket ${c.id} resolved`, time: 'Just now', role: 'Admin' }, ...items]); }} className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold">Resolve</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                7. AUDIT LOGS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Audit Logs' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <FileCheck2 className="w-5 h-5 text-teal-700" />
                      <span>Platform Audit Logs</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">HIPAA & DPDP Act compliance security trail</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {auditEvents.map((a, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <ShieldCheck className="w-5 h-5 text-teal-600 flex-shrink-0" />
                        <span className="font-medium text-slate-800">{a.text}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 flex-shrink-0 ml-4">{a.time} • Role: {a.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                8. USER MANAGEMENT TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'User Management' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <UserCog className="w-5 h-5 text-teal-700" />
                      <span>Platform Users & Access Control</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage system access roles (Admin, Doctor, Patient, Finance)</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">User</th>
                          <th className="pb-2 font-bold">Role</th>
                          <th className="pb-2 font-bold">Email</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 font-bold">Joined</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {usersList.map(u => (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="py-3 flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">{u.initials}</div>
                              <span className="font-bold text-slate-900">{u.name}</span>
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.roleClass}`}>{u.role}</span>
                            </td>
                            <td className="py-3 text-slate-500">{u.email}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{u.status}</span>
                            </td>
                            <td className="py-3 text-slate-400">{u.date}</td>
                            <td className="py-3 text-right space-x-1.5">
                              <button onClick={() => openUserEditor(u)} className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200">Edit</button>
                              <button onClick={() => handleToggleUserStatus(u.id)} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${u.status === 'Active' ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                                {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                9. HEALTH PACKAGES TAB (New — Apollo/Practo inspired)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Health Packages' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Package className="w-5 h-5 text-teal-700" />
                      <span>Health Packages Management</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage diagnostic & wellness packages with ₹ pricing</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => openPackageEditor()} className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">+ Add Package</button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Active Packages', value: healthPackages.filter(p => p.status === 'Active').length, color: 'teal' },
                    { label: 'Total Bookings', value: healthPackages.reduce((s, p) => s + p.bookings, 0).toLocaleString(), color: 'sky' },
                    { label: 'Package Revenue', value: '₹9.42L', color: 'emerald' },
                  ].map((s, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                      <span className={`text-[10px] font-bold uppercase block ${s.color === 'teal' ? 'text-teal-700' : s.color === 'sky' ? 'text-sky-700' : 'text-emerald-700'}`}>{s.label}</span>
                      <span className={`text-2xl font-black block mt-1 ${s.color === 'teal' ? 'text-teal-800' : s.color === 'sky' ? 'text-sky-800' : 'text-emerald-800'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                {/* Package Table */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="space-y-3">
                    {healthPackages.map(pkg => (
                      <div key={pkg.id} className="p-4 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center">
                            {pkg.icon === 'activity' && <Activity className="w-5 h-5 text-teal-700" />}
                            {pkg.icon === 'heart' && <Heart className="w-5 h-5 text-rose-600" />}
                            {pkg.icon === 'zap' && <Zap className="w-5 h-5 text-amber-600" />}
                            {pkg.icon === 'shield' && <ShieldCheck className="w-5 h-5 text-sky-600" />}
                            {pkg.icon === 'star' && <Star className="w-5 h-5 text-purple-600" />}
                          </div>
                          <div>
                            <span className="font-bold text-sm text-slate-900 block">{pkg.name}</span>
                            <span className="text-[10px] text-slate-500">{pkg.tests} tests • {pkg.category} • {pkg.bookings} bookings</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <span className="text-sm font-black text-teal-700 block">₹{pkg.price.toLocaleString()}</span>
                            <span className="text-[10px] text-slate-400 line-through">₹{pkg.originalPrice.toLocaleString()}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${pkg.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{pkg.status}</span>
                          <button
                            onClick={() => handleTogglePackage(pkg.id)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${pkg.status === 'Active' ? 'bg-teal-600' : 'bg-slate-300'}`}
                          >
                            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${pkg.status === 'Active' ? 'translate-x-4' : 'translate-x-1'}`} />
                          </button>
                          <button aria-label={`Edit ${pkg.name}`} onClick={() => openPackageEditor(pkg)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600">
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                10. REVENUE ANALYTICS TAB (New)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Revenue Analytics' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <BarChart2 className="w-5 h-5 text-teal-700" />
                      <span>Revenue Analytics</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Monthly revenue, consultation volume, and financial trends</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Revenue MTD', value: '₹48,920', trend: '+6.2%', color: 'emerald' },
                    { label: 'Consultations MTD', value: '1,024', trend: '+9.4%', color: 'teal' },
                    { label: 'Avg. Per Consultation', value: '₹47.78', trend: '+2.1%', color: 'sky' },
                    { label: 'Refund Rate', value: '3.2%', trend: '-0.8%', color: 'rose' },
                  ].map((kpi, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">{kpi.label}</span>
                      <span className="text-2xl font-black text-slate-900 block mt-1">{kpi.value}</span>
                      <span className={`text-[10px] font-bold block mt-1 ${
                        kpi.color === 'emerald' ? 'text-emerald-600' :
                        kpi.color === 'teal' ? 'text-teal-600' :
                        kpi.color === 'sky' ? 'text-sky-600' :
                        'text-rose-600'
                      }`}>{kpi.trend} vs last month</span>
                    </div>
                  ))}
                </div>

                {/* Bar Chart */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Monthly Revenue (Last 6 Months)</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5">Platform gross revenue before commission deductions</p>
                    </div>
                    <span className="text-[10px] text-teal-700 font-bold">Total: ₹2,41,770</span>
                  </div>
                  <div className="flex items-end space-x-3 h-40">
                    {revenueData.map((d, i) => {
                      const pct = Math.round((d.amount / maxRevenue) * 100);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center space-y-1">
                          <span className="text-[9px] text-slate-500 font-bold">₹{(d.amount / 1000).toFixed(1)}k</span>
                          <div className="w-full flex items-end justify-center" style={{ height: '100px' }}>
                            <div
                              className="w-full rounded-t-lg bg-teal-600 hover:bg-teal-700 transition-colors cursor-pointer"
                              style={{ height: `${pct}%`, minHeight: '8px' }}
                              title={`${d.month}: ₹${d.amount.toLocaleString()}`}
                            ></div>
                          </div>
                          <span className="text-[10px] text-slate-500 font-semibold">{d.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Revenue by Category */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">Revenue by Specialty</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Cardiology', pct: 32, amount: '₹15,654' },
                      { label: 'Dermatology', pct: 24, amount: '₹11,741' },
                      { label: 'Internal Medicine', pct: 20, amount: '₹9,784' },
                      { label: 'Pediatrics', pct: 15, amount: '₹7,338' },
                      { label: 'Neurology', pct: 9, amount: '₹4,403' },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center space-x-3 text-xs">
                        <span className="w-32 text-slate-700 font-semibold flex-shrink-0">{row.label}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div className="bg-teal-600 h-2 rounded-full" style={{ width: `${row.pct}%` }}></div>
                        </div>
                        <span className="w-16 text-right text-slate-500 font-bold flex-shrink-0">{row.amount}</span>
                        <span className="w-8 text-right text-teal-700 font-bold flex-shrink-0">{row.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                11. DOCTOR PERFORMANCE TAB (New)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Doctor Performance' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Star className="w-5 h-5 text-teal-700" />
                      <span>Doctor Performance Metrics</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Consultation ratings, response times, and revenue contribution</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Doctor</th>
                          <th className="pb-2 font-bold">Specialty</th>
                          <th className="pb-2 font-bold">Consultations</th>
                          <th className="pb-2 font-bold">Rating</th>
                          <th className="pb-2 font-bold">Revenue</th>
                          <th className="pb-2 font-bold">Avg Response</th>
                          <th className="pb-2 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {doctorPerformance.map(doc => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-3 flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">{doc.initials}</div>
                              <span className="font-bold text-slate-900">{doc.name}</span>
                            </td>
                            <td className="py-3 text-slate-500">{doc.dept}</td>
                            <td className="py-3 font-bold text-slate-800">{doc.consultations}</td>
                            <td className="py-3">
                              <span className="flex items-center space-x-1">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span className="font-bold text-slate-800">{doc.rating}</span>
                              </span>
                            </td>
                            <td className="py-3 font-bold text-emerald-700">₹{doc.revenue.toLocaleString()}</td>
                            <td className="py-3 text-slate-500">{doc.responseTime}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                doc.status === 'Top Performer' ? 'bg-teal-100 text-teal-800' :
                                doc.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                                'bg-amber-100 text-amber-800'
                              }`}>{doc.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Top Performer Card */}
                <div className="bg-gradient-to-r from-teal-700 to-teal-500 rounded-2xl p-5 text-white">
                  <div className="flex items-center space-x-3">
                    <Award className="w-8 h-8 text-amber-300" />
                    <div>
                      <span className="text-xs font-bold text-teal-200 uppercase tracking-wider block">Top Performer This Month</span>
                      <span className="text-lg font-black">Dr. Emily Carter — Cardiology</span>
                      <span className="text-xs text-teal-100 block mt-0.5">142 consultations • 4.9★ rating • ₹18,540 revenue generated</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                12. SETTINGS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Settings' && (
              <div className="space-y-6 max-w-4xl">
                <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Settings className="w-6 h-6 text-teal-700" />
                      <span>Platform Operations & System Settings</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Configure platform revenue commission, regulatory compliance, and security</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {savedSettings && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Admin platform settings saved and applied system-wide!</span>
                  </div>
                )}

                <form onSubmit={handleSaveSettings} className="space-y-5">
                  {/* General Settings */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Settings className="w-4 h-4 text-teal-700" />
                      <span>General Platform Parameters</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Platform Brand Title</label>
                        <input
                          type="text"
                          value={platformName}
                          onChange={e => setPlatformName(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Platform Commission Rate (%)</label>
                        <input
                          type="number"
                          value={commissionRate}
                          onChange={e => setCommissionRate(e.target.value)}
                          min="0"
                          max="100"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Current effective rate: {commissionRate}% deducted from each consultation payout</p>
                      </div>
                    </div>
                  </div>

                  {/* Platform Toggles */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-teal-700" />
                      <span>Platform Operational Controls</span>
                    </h3>
                    <ToggleSwitch
                      checked={autoVerifyDoctors}
                      onChange={setAutoVerifyDoctors}
                      label="Auto-Verify Doctors"
                      description="Automatically approve doctor applications with valid license numbers"
                    />
                    <ToggleSwitch
                      checked={maintenanceMode}
                      onChange={setMaintenanceMode}
                      label="Maintenance Mode"
                      description="Take platform offline for scheduled maintenance — patients will see maintenance page"
                    />
                  </div>

                  {/* Security Settings */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Lock className="w-4 h-4 text-teal-700" />
                      <span>Security & DPDP Act Data Isolation</span>
                    </h3>
                    <ToggleSwitch
                      checked={twoFactorAuth}
                      onChange={setTwoFactorAuth}
                      label="Enforce 2-Factor Authentication (2FA)"
                      description="Require OTP code for all doctor and admin portal logins"
                    />
                    <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 text-xs text-teal-800">
                      <span className="font-bold block">HIPAA & DPDP Act Compliance</span>
                      <span className="text-teal-700">Last audit: 14 Nov 2026 • Status: Compliant • Next review: Jan 2027</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-2">
                    <button type="button" onClick={() => setActiveNav('Dashboard')} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Platform Settings</span>
                    </button>
                  </div>
                </form>

                {/* Help & Support Section (inside Settings) */}
                <section className="space-y-4 pt-2">
                  <div className="border-b border-slate-200 pb-3">
                    <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
                      <HelpCircle className="h-5 w-5 text-teal-700" />
                      Help & Support
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">System information and technical documentation</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase">Technical Stack</h4>
                      <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Backend</span>
                          <span>FastAPI Python 3.11 (Uvicorn)</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Database</span>
                          <span>PostgreSQL (Async)</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Frontend</span>
                          <span>React 18 + Tailwind CSS 3</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">API Docs</span>
                          <span className="text-teal-700 font-bold">localhost:8000/docs</span>
                        </div>
                      </div>
                    </div>
                    <div className="bg-teal-700 p-5 rounded-2xl text-white space-y-3">
                      <h4 className="text-xs font-bold uppercase text-teal-200">System Status</h4>
                      <div className="space-y-2 text-xs">
                        {[
                          { label: 'API Server', status: 'Operational' },
                          { label: 'Database', status: 'Operational' },
                          { label: 'Video Service', status: 'Operational' },
                          { label: 'Payment Gateway', status: 'Operational' },
                        ].map((s, i) => (
                          <div key={i} className="flex justify-between items-center">
                            <span className="text-teal-100">{s.label}</span>
                            <span className="flex items-center space-x-1 font-bold text-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                              <span>{s.status}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

          </main>
        </div>
      </div>

      {/* Doctor Details & Approval Modal */}
      {selectedDoctorDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedDoctorDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center font-bold text-sm">
                  {selectedDoctorDetail.initials}
                </div>
                <div>
                  <h3 className="text-sm font-bold">{selectedDoctorDetail.name}</h3>
                  <p className="text-[11px] text-teal-200">{selectedDoctorDetail.dept} • {selectedDoctorDetail.status}</p>
                </div>
              </div>
              <button onClick={() => setSelectedDoctorDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Qualifications</span><strong className="text-slate-900">{selectedDoctorDetail.qualifications}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Passed Out Year</span><strong className="text-slate-900">{selectedDoctorDetail.passedOutYear}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Medical License</span><strong>{selectedDoctorDetail.license}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Medical Council</span><strong>{selectedDoctorDetail.council}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Experience</span><strong>{selectedDoctorDetail.experience} years</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Languages</span><strong>{selectedDoctorDetail.languages}</strong></div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact</span>
                <p>{selectedDoctorDetail.email} • {selectedDoctorDetail.phone}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Clinical Bio</span>
                <p className="bg-slate-50 p-3 rounded-xl border border-slate-100">{selectedDoctorDetail.bio}</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              {selectedDoctorDetail.status === 'Pending' && (
                <>
                  <button
                    onClick={() => handleRejectDoctor(selectedDoctorDetail.id)}
                    className="px-4 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApproveDoctor(selectedDoctorDetail.id)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
                  >
                    Approve Doctor
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedDoctorDetail(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Details Modal */}
      {selectedPatientDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedPatientDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{selectedPatientDetail.name}</h3>
                <p className="text-[11px] text-teal-200">{selectedPatientDetail.id} • {selectedPatientDetail.status}</p>
              </div>
              <button onClick={() => setSelectedPatientDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Age / Gender</span><strong>{selectedPatientDetail.age} yrs • {selectedPatientDetail.gender}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Blood Group</span><strong className="text-rose-700">{selectedPatientDetail.bloodGroup}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Phone</span><strong>{selectedPatientDetail.phone}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">City</span><strong>{selectedPatientDetail.city}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Allergies</span><strong>{selectedPatientDetail.allergies}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Conditions</span><strong>{selectedPatientDetail.conditions}</strong></div>
              </div>
              <p className="text-[11px] text-slate-500">Email: {selectedPatientDetail.email} • Total Visits: {selectedPatientDetail.appointmentsCount}</p>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button
                onClick={() => {
                  setNewAptForm((f) => ({ ...f, patientName: selectedPatientDetail.name }));
                  setSelectedPatientDetail(null);
                  setShowAddAppointmentModal(true);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
              >
                Schedule Visit
              </button>
              <button
                onClick={() => setSelectedPatientDetail(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAddPatientModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddPatientModal(false);
          }}
        >
          <form onSubmit={handleCreatePatient} className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Register New Patient</h3>
              <button type="button" onClick={() => setShowAddPatientModal(false)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                <input required type="text" value={newPatientForm.name} onChange={(e) => setNewPatientForm(f => ({ ...f, name: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Email *</label>
                  <input required type="email" value={newPatientForm.email} onChange={(e) => setNewPatientForm(f => ({ ...f, email: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Phone *</label>
                  <input required type="tel" value={newPatientForm.phone} onChange={(e) => setNewPatientForm(f => ({ ...f, phone: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Age</label>
                  <input type="number" min="1" max="120" value={newPatientForm.age} onChange={(e) => setNewPatientForm(f => ({ ...f, age: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Gender</label>
                  <select value={newPatientForm.gender} onChange={(e) => setNewPatientForm(f => ({ ...f, gender: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Blood Group</label>
                  <select value={newPatientForm.bloodGroup} onChange={(e) => setNewPatientForm(f => ({ ...f, bloodGroup: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Allergies</label>
                  <input type="text" value={newPatientForm.allergies} onChange={(e) => setNewPatientForm(f => ({ ...f, allergies: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Conditions</label>
                  <input type="text" value={newPatientForm.conditions} onChange={(e) => setNewPatientForm(f => ({ ...f, conditions: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button type="button" onClick={() => setShowAddPatientModal(false)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">Add Patient</button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Appointment Modal */}
      {showAddAppointmentModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddAppointmentModal(false);
          }}
        >
          <form onSubmit={handleCreateAdminAppointment} className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Schedule Platform Appointment</h3>
              <button type="button" onClick={() => setShowAddAppointmentModal(false)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Patient</label>
                <select value={newAptForm.patientName} onChange={(e) => setNewAptForm(f => ({ ...f, patientName: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                  {patientsRegistry.map(p => <option key={p.id} value={p.name}>{p.name} ({p.id})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Doctor (Verified)</label>
                <select value={newAptForm.doctorName} onChange={(e) => setNewAptForm(f => ({ ...f, doctorName: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                  {allDoctors.filter(d => d.status === 'Verified').map(d => (
                    <option key={d.id} value={d.name}>{d.name} — {d.dept} (₹{d.fee})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Date</label>
                  <input type="date" value={newAptForm.date} onChange={(e) => setNewAptForm(f => ({ ...f, date: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Start</label>
                  <input type="time" value={newAptForm.startTime} onChange={(e) => setNewAptForm(f => ({ ...f, startTime: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">End</label>
                  <input type="time" value={newAptForm.endTime} onChange={(e) => setNewAptForm(f => ({ ...f, endTime: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Mode & Notes</label>
                <div className="flex gap-2 mb-2">
                  {['Video', 'Audio'].map(m => (
                    <button key={m} type="button" onClick={() => setNewAptForm(f => ({ ...f, mode: m }))} className={`flex-1 py-1.5 rounded-xl font-bold border ${newAptForm.mode === m ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{m}</button>
                  ))}
                </div>
                <input type="text" placeholder="Reason or notes..." value={newAptForm.notes} onChange={(e) => setNewAptForm(f => ({ ...f, notes: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button type="button" onClick={() => setShowAddAppointmentModal(false)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">Schedule</button>
            </div>
          </form>
        </div>
      )}

      {/* Appointment Details Modal */}
      {selectedAppointmentDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedAppointmentDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Appointment {selectedAppointmentDetail.id}</h3>
                <p className="text-[11px] text-teal-200">{selectedAppointmentDetail.status}</p>
              </div>
              <button onClick={() => setSelectedAppointmentDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-2.5 text-xs text-slate-700">
              <p><strong>Patient:</strong> {selectedAppointmentDetail.patientName} ({selectedAppointmentDetail.patientId})</p>
              <p><strong>Doctor:</strong> {selectedAppointmentDetail.doctorName} ({selectedAppointmentDetail.speciality})</p>
              <p><strong>Schedule:</strong> {selectedAppointmentDetail.date} • {selectedAppointmentDetail.startTime} - {selectedAppointmentDetail.endTime}</p>
              <p><strong>Mode & Fee:</strong> {selectedAppointmentDetail.mode} • ₹{selectedAppointmentDetail.fee}</p>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <strong className="block mb-0.5">Notes / Pre-visit Context:</strong>
                <span>{selectedAppointmentDetail.notes}</span>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={() => setSelectedAppointmentDetail(null)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-700">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* CMCHIS Preview Modal */}
      {cmchisPreviewCard && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleCloseCmchisPreview();
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-6 py-4 bg-teal-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{cmchisPreviewCard.scheme_name} — {cmchisPreviewCard.cardholder_name}</h3>
                <p className="text-[11px] text-teal-200">{cmchisPreviewCard.card_number_masked}</p>
              </div>
              <button type="button" onClick={handleCloseCmchisPreview} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-slate-100 flex items-center justify-center">
              {cmchisPreviewAsset?.url ? (
                cmchisPreviewCard.mime_type === 'application/pdf' ? (
                  <iframe src={cmchisPreviewAsset.url} title="CMCHIS Card PDF" className="w-full h-[60vh] rounded-xl bg-white border border-slate-200" />
                ) : (
                  <img src={cmchisPreviewAsset.url} alt="Uploaded CMCHIS card" className="max-w-full max-h-[60vh] rounded-xl object-contain bg-white shadow" />
                )
              ) : (
                <p className="text-xs text-slate-500">Loading CMCHIS card document...</p>
              )}
            </div>
            <div className="px-6 py-3 bg-white border-t border-slate-100 flex justify-end">
              <button type="button" onClick={handleCloseCmchisPreview} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CMCHIS Reject Modal */}
      {cmchisRejectTarget && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCmchisRejectTarget(null);
          }}
        >
          <form onSubmit={handleRejectCmchisSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject CMCHIS Card Upload</h3>
            <p className="text-xs text-slate-500">
              Cardholder: <strong>{cmchisRejectTarget.cardholder_name}</strong> ({cmchisRejectTarget.card_number_masked})
            </p>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Rejection Reason *</label>
              <textarea
                required
                rows={3}
                value={cmchisRejectReason}
                onChange={(e) => setCmchisRejectReason(e.target.value)}
                placeholder="e.g. Uploaded card image is blurry or card number mismatch."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setCmchisRejectTarget(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold">
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingUser(null); }}>
          <form onSubmit={handleSaveUser} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between"><h3 className="text-base font-bold text-slate-900">Edit user</h3><button type="button" aria-label="Close edit user" onClick={() => setEditingUser(null)} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <label className="block text-xs font-semibold text-slate-600">Name<input required value={userEditForm.name} onChange={(event) => setUserEditForm((form) => ({ ...form, name: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Email<input required type="email" value={userEditForm.email} onChange={(event) => setUserEditForm((form) => ({ ...form, email: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Role<select value={userEditForm.role} onChange={(event) => setUserEditForm((form) => ({ ...form, role: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"><option>Admin</option><option>Doctor</option><option>Patient</option><option>Finance</option></select></label>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingUser(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button><button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Save changes</button></div>
          </form>
        </div>
      )}

      {showPackageEditor && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPackageEditor(false); }}>
          <form onSubmit={handleSavePackage} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between"><h3 className="text-base font-bold text-slate-900">{editingPackageId ? 'Edit health package' : 'Add health package'}</h3><button type="button" aria-label="Close package editor" onClick={() => setShowPackageEditor(false)} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <label className="block text-xs font-semibold text-slate-600">Package name<input required value={packageForm.name} onChange={(event) => setPackageForm((form) => ({ ...form, name: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Category<input required value={packageForm.category} onChange={(event) => setPackageForm((form) => ({ ...form, category: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <div className="grid grid-cols-3 gap-3"><label className="text-xs font-semibold text-slate-600">Tests<input required min="1" type="number" value={packageForm.tests} onChange={(event) => setPackageForm((form) => ({ ...form, tests: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label><label className="text-xs font-semibold text-slate-600">Price<input required min="1" type="number" value={packageForm.price} onChange={(event) => setPackageForm((form) => ({ ...form, price: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label><label className="text-xs font-semibold text-slate-600">Original<input required min="1" type="number" value={packageForm.originalPrice} onChange={(event) => setPackageForm((form) => ({ ...form, originalPrice: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowPackageEditor(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button><button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Save package</button></div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminExactDashboard;
