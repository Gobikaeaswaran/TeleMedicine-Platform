import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { 
  LayoutDashboard, Calendar, Users, FileText, CreditCard, 
  Settings, HelpCircle, MessageSquare, Sparkles, LogOut, ShieldCheck, 
  FileCheck2, Activity, UserCog, Stethoscope, User
} from 'lucide-react';

const Sidebar = ({ activeRole = "patient" }) => {
  const { user, logout } = useAuth();
  const { t, getBilingual } = useLanguage();
  const navigate = useNavigate();

  // Navigation Items per Role matching the mockups
  const patientNav = [
    { to: "/patient/dashboard", label: getBilingual("dashboard"), icon: LayoutDashboard },
    { to: "/patient/appointments", label: getBilingual("appointments"), icon: Calendar },
    { to: "/patient/find-doctors", label: getBilingual("findDoctor"), icon: Stethoscope },
    { to: "/patient/prescriptions", label: getBilingual("myPrescriptions"), icon: FileText },
    { to: "/patient/records", label: getBilingual("healthRecords"), icon: FileCheck2 },
    { to: "/patient/dashboard", state: { section: 'Profile' }, label: "My Profile", icon: User },
  ];

  const doctorNav = [
    { to: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/doctor/schedule", label: "Appointments", icon: Calendar },
    { to: "/doctor/patients", label: "Patients", icon: Users },
    { to: "/doctor/messages", label: "Messages (5)", icon: MessageSquare },
    { to: "/doctor/profile", label: "Doctor Profile", icon: User },
    { to: "/doctor/billing", label: "Billing", icon: CreditCard },
    { to: "/doctor/settings", label: "Settings", icon: Settings },
  ];

  const adminNav = [
    { to: "/admin/overview", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/verifications", label: "Doctors", icon: Stethoscope },
    { to: "/admin/patients", label: "Patients", icon: Users },
    { to: "/admin/appointments", label: "Appointments", icon: Calendar },
    { to: "/admin/payments", label: "Payments & Refunds", icon: CreditCard },
    { to: "/admin/support", label: "Complaints & Support (3)", icon: MessageSquare },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: FileCheck2 },
    { to: "/admin/users", label: "User Management", icon: UserCog },
    { to: "/admin/settings", label: "Settings", icon: Settings },
    { to: "/admin/help", label: "Help & Support", icon: HelpCircle },
  ];

  const currentNav = activeRole === 'admin' ? adminNav : activeRole === 'doctor' ? doctorNav : patientNav;

  return (
    <aside className="w-64 bg-teal-900 text-teal-100 flex flex-col justify-between h-full overflow-hidden p-4 shadow-xl select-none flex-shrink-0">
      {/* Top Profile Tag & Navigation Links */}
      <div className="space-y-6">
        {/* User Card */}
        <div className="bg-teal-800/80 rounded-2xl p-3 flex items-center space-x-3 border border-teal-700/50">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
            {user?.fullName?.includes('Priya') ? 'PR' : (user?.fullName ? user.fullName.substring(0, 2).toUpperCase() : 'PR')}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-white truncate">{user?.fullName || 'Priya Kannan'}</h4>
            <p className="text-[10px] text-teal-300 font-medium">ID: {user?.id ? `PAT-${user.id.substring(0, 6).toUpperCase()}` : 'PAT-PAT_28'}</p>
          </div>
        </div>

        {/* Menu Title */}
        <div className="px-2">
          <p className="text-[10px] uppercase font-bold text-teal-300 tracking-wider">Navigation Menu</p>
        </div>

        {/* Links */}
        <nav className="space-y-1">
          {currentNav.map((item, idx) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={idx}
                to={item.to}
                state={item.state}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-md font-bold'
                      : 'text-teal-200 hover:bg-teal-800/60 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Promo & Signout */}
      <div className="space-y-4 pt-6 border-t border-teal-800">
        {activeRole === 'patient' && (
          <div className="bg-gradient-to-br from-teal-700 to-teal-800 rounded-2xl p-3.5 border border-teal-600/50 shadow-md">
            <div className="flex items-center space-x-2 text-white">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold">{t('upgradeTitle')}</span>
            </div>
            <p className="text-[11px] text-teal-200 mt-1">{t('upgradeSubtitle')}</p>
            <button onClick={() => navigate('/patient/find-doctors')} className="mt-2 w-full py-1.5 bg-white text-teal-900 rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm">
              Explore care options
            </button>
          </div>
        )}

        {activeRole === 'doctor' && (
          <div className="bg-teal-800/90 rounded-2xl p-3.5 border border-teal-700/60 shadow-md">
            <div className="flex items-center space-x-2 text-white">
              <Sparkles className="w-4 h-4 text-teal-300" />
              <span className="text-xs font-bold">AI Clinical Assistant</span>
            </div>
            <p className="text-[11px] text-teal-200 mt-1">Get instant patient insights powered by AI</p>
            <button onClick={() => navigate('/doctor/dashboard')} className="mt-2 w-full py-1.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-500 transition-all shadow-sm">
              Open AI Copilot
            </button>
          </div>
        )}

        <button
          onClick={logout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-teal-950/60 hover:bg-red-900/50 text-teal-300 hover:text-red-200 text-xs font-bold transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out / வெளியேறு</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
