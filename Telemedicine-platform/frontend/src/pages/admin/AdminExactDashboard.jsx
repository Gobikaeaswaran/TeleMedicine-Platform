import React, { useState } from 'react';
import {
  Users, Stethoscope, Calendar, DollarSign, Check, X,
  AlertCircle, ShieldCheck, ChevronRight, Search, Bell,
  LayoutDashboard, CreditCard, MessageSquare, FileCheck2, UserCog,
  Settings, HelpCircle, LogOut, Activity, Lock, RefreshCw, Eye,
  TrendingUp, Package, Star, BarChart2, ToggleLeft, ToggleRight,
  Heart, Zap, Award, Edit, Ban, UserX
} from 'lucide-react';

const AdminExactDashboard = ({ onLogout }) => {
  const [activeNav, setActiveNav] = useState('Dashboard');

  // Settings State
  const [platformName, setPlatformName] = useState('TelemediCare Platform');
  const [commissionRate, setCommissionRate] = useState('15');
  const [autoVerifyDoctors, setAutoVerifyDoctors] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [savedSettings, setSavedSettings] = useState(false);

  // Dynamic Data States
  const [pendingDoctors, setPendingDoctors] = useState([
    { id: 'doc-01', initials: 'DR', name: 'Dr. Emily Rodriguez', dept: 'Cardiology', time: 'Submitted 2 days ago', license: 'CA-98231', status: 'Pending' },
    { id: 'doc-02', initials: 'DK', name: 'Dr. Ken Tran', dept: 'Pediatrics', time: 'Submitted 1 day ago', license: 'TX-44109', status: 'Pending' },
    { id: 'doc-03', initials: 'AS', name: 'Dr. Aisha Singh', dept: 'Dermatology', time: 'Submitted 5 hours ago', license: 'NY-77922', status: 'Pending' },
    { id: 'doc-04', initials: 'MB', name: 'Dr. Marcus Bell', dept: 'Neurology', time: 'Submitted 1 hour ago', license: 'FL-66512', status: 'Pending' },
  ]);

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
    setAuditEvents([
      { text: `${doc ? doc.name : docId} approved by Admin`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

  const handleRejectDoctor = (docId) => {
    const doc = pendingDoctors.find(d => d.id === docId);
    setPendingDoctors(pendingDoctors.filter(d => d.id !== docId));
    setAuditEvents([
      { text: `${doc ? doc.name : docId} application rejected`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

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

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Doctors', icon: Stethoscope },
    { name: 'Patients', icon: Users },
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
    <div className="bg-[#eef2f6] text-slate-800 font-sans p-3 sm:p-5 antialiased min-h-screen">
      <div className="max-w-[1400px] mx-auto bg-white rounded-[24px] shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">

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
            <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <Search className="w-4 h-4 text-slate-400" />
            </button>
            <div className="relative">
              <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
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
        <div className="flex flex-1 min-h-[800px]">

          {/* ── Left Dark Teal Sidebar ─────────────────────────────────── */}
          <aside className="w-56 bg-teal-700 text-white flex flex-col justify-between py-5 px-3 flex-shrink-0">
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
          <main className="flex-1 bg-[#f4f7fa] p-6 lg:p-7 space-y-5 overflow-y-auto">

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
                    { label: 'Total Doctors', value: '128', sub: '↑ 12 new pending', Icon: Stethoscope, color: 'teal' },
                    { label: 'Total Patients', value: '2,436', sub: '↑ 84 this week', Icon: Users, color: 'teal' },
                    { label: 'Appointments Today', value: '94', sub: '32 completed • 8 ongoing', Icon: Calendar, color: 'teal' },
                    { label: 'Revenue (MTD)', value: '₹48,920', sub: '↑ 6.2% vs last month', Icon: DollarSign, color: 'emerald' },
                  ].map((card, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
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

                {/* 2-Column Split */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Left Column */}
                  <div className="space-y-5">
                    {/* Verify Doctors */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900">Verify Doctors — Pending Approval</h3>
                        <p className="text-[10px] text-slate-400">Review and approve new doctor applications</p>
                      </div>
                      <div className="space-y-2.5">
                        {pendingDoctors.slice(0, 3).map(doc => (
                          <div key={doc.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">
                                {doc.initials}
                              </div>
                              <div>
                                <span className="font-bold text-xs text-slate-900 block leading-tight">{doc.name}</span>
                                <span className="text-[10px] text-slate-400 block">{doc.dept} • {doc.time} • {doc.license}</span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-1.5">
                              <button onClick={() => handleApproveDoctor(doc.id)} className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-sm">Approve</button>
                              <button onClick={() => handleRejectDoctor(doc.id)} className="px-3 py-1 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold">Reject</button>
                            </div>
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
                2. DOCTORS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Doctors' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Stethoscope className="w-5 h-5 text-teal-700" />
                      <span>Doctor Verification & Clinical Roster</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage physician applications, state medical board licenses, and approvals</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase">Pending Applications ({pendingDoctors.length})</h3>
                  {pendingDoctors.length === 0 && (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      <Check className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                      All applications have been reviewed.
                    </div>
                  )}
                  <div className="space-y-3">
                    {pendingDoctors.map(doc => (
                      <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-xs">{doc.initials}</div>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">{doc.name}</span>
                            <span className="text-[11px] text-teal-700 font-semibold block">{doc.dept} Specialist</span>
                            <span className="text-[10px] text-slate-400 block">License: <strong>{doc.license}</strong> • {doc.time}</span>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <button onClick={() => handleApproveDoctor(doc.id)} className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm">Approve Doctor</button>
                          <button onClick={() => handleRejectDoctor(doc.id)} className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold">Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                3. PATIENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Patients' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Users className="w-5 h-5 text-teal-700" />
                      <span>Registered Patients Registry</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">2,436 active patient accounts under DPDP Act privacy guidelines</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Active Patients', value: '2,398', color: 'teal' },
                    { label: 'Pending ID Verification', value: '26', color: 'amber' },
                    { label: 'Suspended', value: '12', color: 'red' },
                  ].map((s, i) => (
                    <div key={i} className={`p-4 rounded-2xl border bg-white shadow-sm`}>
                      <span className={`text-[10px] font-bold block uppercase ${s.color === 'teal' ? 'text-teal-700' : s.color === 'amber' ? 'text-amber-700' : 'text-red-700'}`}>{s.label}</span>
                      <span className={`text-3xl font-black block mt-1 ${s.color === 'teal' ? 'text-teal-800' : s.color === 'amber' ? 'text-amber-800' : 'text-red-800'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                4. APPOINTMENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Appointments' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Calendar className="w-5 h-5 text-teal-700" />
                      <span>Platform Appointments</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Platform-wide consultation schedule management</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {[
                      { label: 'Total Today', value: '94', color: 'teal' },
                      { label: 'Completed', value: '32', color: 'emerald' },
                      { label: 'Ongoing', value: '8', color: 'sky' },
                      { label: 'Cancelled', value: '6', color: 'red' },
                    ].map((s, i) => (
                      <div key={i} className={`p-3 rounded-xl bg-slate-50 border border-slate-100`}>
                        <span className="text-[10px] font-bold text-slate-500 block uppercase">{s.label}</span>
                        <span className={`text-2xl font-black block mt-0.5 ${s.color === 'teal' ? 'text-teal-700' : s.color === 'emerald' ? 'text-emerald-700' : s.color === 'sky' ? 'text-sky-700' : 'text-red-700'}`}>{s.value}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-600">94 total appointments scheduled today across Cardiology, Dermatology, Pediatrics, and General Medicine.</p>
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
                          <button className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold">Resolve</button>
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
                              <button className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200">Edit</button>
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
                    <button className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">+ Add Package</button>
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
                          <button className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600">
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
                      <span className="text-xs text-teal-100 block mt-0.5">142 consultations • 4.9★ rating • $18,540 revenue generated</span>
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
    </div>
  );
};

export default AdminExactDashboard;
