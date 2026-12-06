import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Activity, Mail, Lock, ShieldAlert, ShieldCheck, Video, FileHeart, CheckCircle2 } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useAuth();

  const [email, setEmail] = useState('admin@telemed.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSuccessfulAuth = (authData) => {
    loginUser(authData);
    const requestedPage = location.state?.from;
    const patientCanContinue = authData.role === 'patient' && requestedPage?.startsWith('/patient/');
    const dashboard = authData.role === 'admin'
      ? '/admin/dashboard'
      : authData.role === 'doctor'
        ? '/doctor/dashboard'
        : '/patient/dashboard';
    navigate(patientCanContinue ? requestedPage : dashboard, { replace: true });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // First attempt actual backend authentication
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);

      const res = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      handleSuccessfulAuth(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string'
        ? detail
        : 'Could not connect to the registration service. Please try again or use a demo role.');
      console.error('Failed to sign in', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoRole = (role) => {
    if (role === 'patient') {
      setEmail('patient@telemed.com');
      setPassword('Patient@123');
      handleSuccessfulAuth({
        access_token: 'demo_token_patient',
        role: 'patient',
        user_id: 'pat_2841',
        full_name: 'Priya Kannan',
        email: 'patient@telemed.com'
      });
    } else if (role === 'doctor') {
      setEmail('dr.sharma@telemed.com');
      setPassword('Doctor@123');
      handleSuccessfulAuth({
        access_token: 'demo_token_doctor',
        role: 'doctor',
        user_id: 'doc_102',
        full_name: 'Dr. Emily Carter',
        email: 'dr.sharma@telemed.com'
      });
    } else if (role === 'admin') {
      setEmail('admin@telemed.com');
      setPassword('Admin@123');
      handleSuccessfulAuth({
        access_token: 'demo_token_admin',
        role: 'admin',
        user_id: 'adm_001',
        full_name: 'Sarah Chen',
        email: 'admin@telemed.com'
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f7f6] flex flex-col font-sans text-slate-800 antialiased">
      {/* Top Navbar matching exact user screenshot */}
      <header className="bg-white border-b border-slate-200/80 px-6 sm:px-10 py-3.5 flex items-center justify-between shadow-xs sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          {/* Logo icon */}
          <div className="w-8 h-8 rounded-lg bg-[#0084a8] flex items-center justify-center text-white shadow-xs">
            <Activity className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold text-slate-900 tracking-tight">TeleMedCare</span>
          <span className="text-[11px] font-semibold text-[#008170] bg-[#e6f7f5] border border-[#a3e3d9] px-2.5 py-0.5 rounded-full ml-1">
            Verified Doctors
          </span>
        </div>

        <div className="flex items-center space-x-5">
          <Link 
            to="/login" 
            className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            Log in
          </Link>
          <Link
            to="/register"
            className="bg-[#0084a8] hover:bg-[#007393] text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-xs"
          >
            Register
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <section className="hidden lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-800">
              <ShieldCheck className="h-4 w-4" />
              Care that stays connected
            </div>
            <h1 className="mt-6 max-w-lg text-4xl font-black leading-tight tracking-tight text-slate-950">
              Your next step in care starts here.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
              Sign in to manage consultations, meet your care team and keep your health information close.
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: Video, title: 'Convenient video visits', detail: 'Connect with your doctor from home.' },
                { icon: FileHeart, title: 'Your care in one place', detail: 'Find appointments and prescriptions in your portal.' },
                { icon: CheckCircle2, title: 'Role-based access', detail: 'Patient, doctor and admin portals stay separate.' },
              ].map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 p-4 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" /></span>
                  <div><p className="text-sm font-bold text-slate-900">{title}</p><p className="mt-0.5 text-xs text-slate-500">{detail}</p></div>
                </div>
              ))}
            </div>
          </section>

        <div className="mx-auto w-full max-w-[440px] rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-teal-950/5 transition-all sm:p-8">
          
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Welcome Back</h1>
            <p className="text-xs text-slate-500 mt-1">Sign in to your TeleMed account</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                EMAIL ADDRESS
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@telemed.com"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                PASSWORD
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#0084a8] hover:bg-[#007393] text-white rounded-xl font-semibold text-sm transition-all shadow-xs mt-2"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Demo Roles Section matching screenshot */}
          <div className="mt-7 pt-5 border-t border-slate-100">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
              QUICK DEMO ROLES
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoRole('patient')}
                className="py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-700 text-center transition-all shadow-2xs active:scale-95"
              >
                Patient
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoRole('doctor')}
                className="py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-700 text-center transition-all shadow-2xs active:scale-95"
              >
                Doctor
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoRole('admin')}
                className="py-2 px-3 bg-sky-50/70 hover:bg-sky-100 border border-sky-200 hover:border-sky-300 rounded-xl text-xs font-semibold text-sky-900 text-center transition-all shadow-2xs active:scale-95"
              >
                Admin
              </button>
            </div>
          </div>

        </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
