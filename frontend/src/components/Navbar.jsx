import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Activity, User, LogOut, Video, Calendar, ShieldCheck, FileText } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-teal-400 flex items-center justify-center text-white shadow-md">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">TeleMed<span className="text-sky-600">Care</span></span>
              <span className="hidden md:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                Verified Doctors
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                {user.role === 'patient' && (
                  <div className="flex items-center space-x-3">
                    <Link to="/patient/find-doctors" className="text-sm font-medium text-slate-700 hover:text-sky-600 flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>Find Doctors</span>
                    </Link>
                    <Link to="/patient/appointments" className="text-sm font-medium text-slate-700 hover:text-sky-600">
                      My Appointments
                    </Link>
                    <Link to="/patient/prescriptions" className="text-sm font-medium text-slate-700 hover:text-sky-600 flex items-center space-x-1">
                      <FileText className="w-4 h-4" />
                      <span>Prescriptions</span>
                    </Link>
                  </div>
                )}

                {user.role === 'doctor' && (
                  <div className="flex items-center space-x-3">
                    <Link to="/doctor/schedule" className="text-sm font-medium text-slate-700 hover:text-sky-600">
                      My Queue & Schedule
                    </Link>
                    <Link to="/doctor/profile" className="text-sm font-medium text-slate-700 hover:text-sky-600">
                      Doctor Profile
                    </Link>
                  </div>
                )}

                {user.role === 'admin' && (
                  <div className="flex items-center space-x-3">
                    <Link to="/admin/verifications" className="text-sm font-medium text-slate-700 hover:text-sky-600 flex items-center space-x-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Doctor KYC Verification</span>
                    </Link>
                    <Link to="/admin/overview" className="text-sm font-medium text-slate-700 hover:text-sky-600">
                      Platform Overview
                    </Link>
                  </div>
                )}

                <div className="h-6 w-px bg-slate-200"></div>

                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-medium text-xs">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </div>
                  <span className="text-sm font-medium text-slate-800 hidden sm:inline-block">{user.fullName}</span>
                  <button 
                    onClick={logout}
                    title="Sign Out"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-sky-600">
                  Log in
                </Link>
                <Link to="/register" className="text-sm font-medium px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors shadow-sm">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
