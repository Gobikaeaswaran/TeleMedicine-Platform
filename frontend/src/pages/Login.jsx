import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import {
  Activity, ArrowLeft, ArrowRight, Mail, Lock, ShieldAlert,
  ShieldCheck, Video, FileHeart, CheckCircle2
} from 'lucide-react';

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
      const res = await api.post('/auth/login', {
        email,
        password,
      });
      handleSuccessfulAuth(res.data);
    } catch (err) {
      const rawDetail = err.response?.data?.detail;
      const formattedDetail = Array.isArray(rawDetail)
        ? rawDetail.map((item) => (item?.msg || '').replace(/^Value error,\s*/i, '')).filter(Boolean).join('. ')
        : typeof rawDetail === 'string'
          ? rawDetail
          : '';
      const isServerUnreachable = !err.response || (err.response.status >= 500 && !formattedDetail);
      if (isServerUnreachable) {
        const normalizedEmail = email.trim().toLowerCase();
        const defaultDemoAccounts = {
          'patient@telemed.com': {
            access_token: 'demo_token_patient',
            role: 'patient',
            user_id: 'pat_2841',
            full_name: 'Priya Kannan',
            email: 'patient@telemed.com',
            password: 'Patient@123',
          },
          'dr.sharma@telemed.com': {
            access_token: 'demo_token_doctor',
            role: 'doctor',
            user_id: 'doc_102',
            full_name: 'Dr. Emily Carter',
            email: 'dr.sharma@telemed.com',
            password: 'Doctor@123',
          },
          'admin@telemed.com': {
            access_token: 'demo_token_admin',
            role: 'admin',
            user_id: 'adm_001',
            full_name: 'Sarah Chen',
            email: 'admin@telemed.com',
            password: 'Admin@123',
          },
        };
        try {
          const savedAccounts = JSON.parse(localStorage.getItem('telemed_demo_accounts') || '{}');
          const matched = savedAccounts[normalizedEmail] || defaultDemoAccounts[normalizedEmail];
          if (matched) {
            if (matched.password && matched.password !== password) {
              setError('Incorrect email or password.');
              return;
            }
            handleSuccessfulAuth(matched);
            return;
          }
        } catch {
          // Fall through to error message
        }
      }
      setError(
        formattedDetail ||
        (isServerUnreachable
          ? 'Backend server is unreachable on port 8000, and no local account was found for this email. Start the FastAPI backend, Register a new account, or use Quick Demo Roles below.'
          : 'Could not sign in. Please check your credentials and try again.')
      );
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
    <div className="min-h-screen grid lg:grid-cols-[46%_54%] bg-[#f4f7f9] font-sans text-slate-800 antialiased">
      {/* Left Deep-Teal Clinical Panel (Matching Screenshot 4) */}
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#064e5f] via-[#006b80] to-[#0a3140] text-white p-10 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />

        {/* Top Brand + Home */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white shadow-xs">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white block leading-tight">TeleMedCare</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-200">Verified Doctors</span>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center Highlight Content (Preserving exact existing text) */}
        <div className="relative space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-teal-50">
            <ShieldCheck className="h-4 w-4 text-teal-200" />
            <span>Care that stays connected</span>
          </div>

          <div>
            <h1 className="max-w-lg text-3xl font-black leading-tight tracking-tight text-white">
              Your next step in care starts here.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-teal-100/90">
              Sign in to manage consultations, meet your care team and keep your health information close.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { icon: Video, title: 'Convenient video visits', detail: 'Connect with your doctor from home.' },
              { icon: FileHeart, title: 'Your care in one place', detail: 'Find appointments and prescriptions in your portal.' },
              { icon: CheckCircle2, title: 'Role-based access', detail: 'Patient, doctor and admin portals stay separate.' },
            ].map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-teal-100">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-teal-100/80">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="relative flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-teal-100/80">
          <span>TeleMedCare</span>
          <span>Verified Doctors</span>
        </div>
      </aside>

      {/* Right Column: Top Utility Bar + Centered Auth Card */}
      <div className="flex flex-col min-h-screen">
        <header className="bg-white lg:bg-transparent border-b border-slate-200/80 lg:border-b-0 px-6 sm:px-10 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-[#00738a] flex items-center justify-center text-white shadow-xs">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">TeleMedCare</span>
            <span className="text-[11px] font-semibold text-[#008170] bg-[#e6f7f5] border border-[#a3e3d9] px-2.5 py-0.5 rounded-full">
              Verified Doctors
            </span>
          </div>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Lock className="h-3.5 w-3.5 text-[#00738a]" />
            Log in
          </span>

          <div className="flex items-center space-x-4">
            <Link
              to="/login"
              className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="bg-[#d97706] hover:bg-[#b45309] text-white px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs"
            >
              Register
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="mx-auto w-full max-w-[440px] rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_12px_40px_rgba(15,23,42,0.07)] transition-all sm:p-8">
            <div className="text-center mb-6">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#00738a] bg-teal-50 border border-teal-100 px-3 py-1 rounded-full mb-2.5">
                Sign in to your TeleMed account
              </span>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Welcome Back</h1>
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
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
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
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#00738a] hover:bg-[#064e5f] disabled:opacity-60 text-white rounded-xl font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Demo Roles Section */}
            <div className="mt-7 pt-5 border-t border-slate-100">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
                QUICK DEMO ROLES
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoRole('patient')}
                  className="py-2 px-3 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-[#00738a]/40 rounded-xl text-xs font-semibold text-slate-700 hover:text-[#00738a] text-center transition-all shadow-2xs active:scale-95"
                >
                  Patient
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemoRole('doctor')}
                  className="py-2 px-3 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-[#00738a]/40 rounded-xl text-xs font-semibold text-slate-700 hover:text-[#00738a] text-center transition-all shadow-2xs active:scale-95"
                >
                  Doctor
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemoRole('admin')}
                  className="py-2 px-3 bg-teal-50/70 hover:bg-teal-100 border border-teal-200 hover:border-teal-300 rounded-xl text-xs font-semibold text-[#00738a] text-center transition-all shadow-2xs active:scale-95"
                >
                  Admin
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Login;
