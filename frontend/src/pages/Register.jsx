import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import {
  Activity, ArrowLeft, ArrowRight, CheckCircle2, ClipboardList,
  ShieldAlert, ShieldCheck, Stethoscope, User
} from 'lucide-react';

const calculateAge = (birthDate) => {
  if (!birthDate) return null;
  const dateOfBirth = new Date(`${birthDate}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const beforeBirthday = today.getMonth() < dateOfBirth.getMonth()
    || (today.getMonth() === dateOfBirth.getMonth() && today.getDate() < dateOfBirth.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 ? age : null;
};

const Register = () => {
  const navigate = useNavigate();
  const { loginUser } = useAuth();

  const [role, setRole] = useState('doctor');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [gender, setGender] = useState('');
  const [qualification, setQualification] = useState('');
  const [passedOutYear, setPassedOutYear] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [doctorApplicationSubmitted, setDoctorApplicationSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!consent) {
      setError('You must agree to the Telemedicine Consent and Data Privacy terms.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/register', {
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        password,
        role,
        ...(role === 'doctor' ? {
          date_of_birth: dateOfBirth,
          gender,
          qualifications: qualification.trim(),
          passed_out_year: Number(passedOutYear),
        } : {
          date_of_birth: dateOfBirth,
          height_cm: Number(heightCm),
          weight_kg: Number(weightKg),
        }),
      });

      if (role === 'doctor') {
        setDoctorApplicationSubmitted(true);
        return;
      }

      loginUser(res.data);
      navigate('/patient/dashboard', { replace: true });
    } catch (err) {
      const rawDetail = err.response?.data?.detail;
      const formattedDetail = Array.isArray(rawDetail)
        ? rawDetail.map((item) => (item?.msg || '').replace(/^Value error,\s*/i, '')).filter(Boolean).join('. ')
        : typeof rawDetail === 'string'
          ? rawDetail
          : '';
      const isServerUnreachable = !err.response || (err.response.status >= 500 && !formattedDetail);

      if (isServerUnreachable && role === 'patient') {
        const deterministicId = `pat_${btoa(unescape(encodeURIComponent(email.trim().toLowerCase()))).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;
        const authData = {
          access_token: `demo_token_patient_${deterministicId}`,
          role: 'patient',
          user_id: deterministicId,
          full_name: fullName.trim() || 'Patient User',
          email: email.trim() || 'patient@example.com',
          phone_number: phoneNumber.trim(),
        };
        try {
          const existingAccounts = JSON.parse(localStorage.getItem('telemed_demo_accounts') || '{}');
          existingAccounts[authData.email.toLowerCase()] = {
            ...authData,
            password,
          };
          localStorage.setItem('telemed_demo_accounts', JSON.stringify(existingAccounts));
          localStorage.setItem(`telemed_patient_profile_${authData.user_id}`, JSON.stringify({
            date_of_birth: dateOfBirth,
            height_cm: Number(heightCm),
            weight_kg: Number(weightKg),
            phone: phoneNumber.trim(),
            email: email.trim(),
          }));
        } catch {
          // Ignore storage error
        }
        loginUser(authData);
        navigate('/patient/dashboard', { replace: true });
      } else if (isServerUnreachable) {
        setError('Cannot connect to the backend server (http://localhost:8000). Start the backend API to submit doctor registration.');
        console.error('Backend unreachable during registration', err);
      } else {
        setError(formattedDetail || 'Registration could not be completed. Check your details and try again.');
        console.error('Failed to register account', err);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[42%_58%] bg-[#f4f7f9] font-sans text-slate-800 antialiased">
      {/* Left Deep-Teal Clinical Panel (Matching Screenshots 2 & 3) */}
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#064e5f] via-[#006b80] to-[#0a3140] text-white p-10 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />

        {/* Top Brand + Home Link */}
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

        {/* Center Info */}
        <div className="relative space-y-6 my-auto py-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-teal-100">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-200" />
            {role === 'doctor' ? 'I am a Doctor' : 'I am a Patient'}
          </span>

          <div>
            <h2 className="text-3xl font-black leading-tight tracking-tight text-white">
              Join the Telemedicine Consultation Network
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-teal-100/90">
              {role === 'doctor'
                ? 'Your doctor profile is awaiting administrator verification. You can sign in to the doctor portal after your credentials are approved.'
                : 'Create Account to manage your personal health vitals, appointments, and online consultations.'}
            </p>
          </div>

          <div className="space-y-3">
            {role === 'doctor' ? (
              <>
                <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-teal-100">
                    <Stethoscope className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">STUDY / QUALIFICATION & PASSED-OUT YEAR</p>
                    <p className="mt-0.5 text-[11px] text-teal-100/80">Verified before access to the doctor portal.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-teal-100">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Indian Telemedicine Practice Guidelines 2020</p>
                    <p className="mt-0.5 text-[11px] text-teal-100/80">DPDP Act data privacy terms.</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-teal-100">
                    <ClipboardList className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">DATE OF BIRTH • HEIGHT (CM) • WEIGHT (KG)</p>
                    <p className="mt-0.5 text-[11px] text-teal-100/80">Age will be calculated from your date of birth.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-teal-100">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Indian Telemedicine Practice Guidelines 2020</p>
                    <p className="mt-0.5 text-[11px] text-teal-100/80">DPDP Act data privacy terms.</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Note */}
        <div className="relative flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-teal-100/80">
          <span>TeleMedCare</span>
          <span>DPDP Act data privacy terms</span>
        </div>
      </aside>

      {/* Right Column: Top Utility Bar + Centered Crisp Card */}
      <div className="flex flex-col min-h-screen">
        {/* Top Utility Header */}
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
            <ShieldCheck className="h-4 w-4 text-[#00738a]" />
            Create Account
          </span>

          <div className="flex items-center space-x-4">
            <span className="hidden sm:inline text-xs text-slate-500">Already registered?</span>
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="bg-[#00738a] hover:bg-[#064e5f] text-white px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs"
            >
              Register
            </Link>
          </div>
        </header>

        {/* Main Form Card */}
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-3xl shadow-[0_12px_40px_rgba(15,23,42,0.07)] border border-slate-200/80 max-w-2xl w-full p-6 sm:p-8 transition-all">
            {/* Top Row inside Card: Title + Role Toggle Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#00738a] bg-teal-50 border border-teal-100 px-2.5 py-0.5 rounded-full mb-1.5">
                  ACCOUNT ROLE
                </span>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Create Account</h1>
                <p className="text-xs text-slate-500 mt-0.5">Join the Telemedicine Consultation Network</p>
              </div>

              {/* Account Role Selector Pills */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setRole('patient')}
                  className={`inline-flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-bold transition-all ${
                    role === 'patient'
                      ? 'bg-[#00738a] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>I am a Patient</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('doctor')}
                  className={`inline-flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-bold transition-all ${
                    role === 'doctor'
                      ? 'bg-[#00738a] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stethoscope className="h-3.5 w-3.5" />
                  <span>I am a Doctor</span>
                </button>
              </div>
            </div>

            {doctorApplicationSubmitted ? (
              <section role="status" className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <div>
                  <h2 className="text-lg font-bold text-emerald-950">Application submitted</h2>
                  <p className="mt-2 text-sm leading-6 text-emerald-900">
                    Your doctor profile is awaiting administrator verification. You can sign in to the doctor portal after your credentials are approved.
                  </p>
                </div>
                <Link to="/login" className="inline-flex rounded-xl bg-[#00738a] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#064e5f]">
                  Return to sign in
                </Link>
              </section>
            ) : null}

            {!doctorApplicationSubmitted && error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!doctorApplicationSubmitted && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* 2-Column Primary Inputs */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      {role === 'doctor' ? 'DOCTOR NAME' : 'FULL LEGAL NAME'}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rohan Verma"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      MOBILE NUMBER
                    </label>
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      EMAIL ADDRESS
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rohan@example.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      PASSWORD
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a] transition-all"
                    />
                  </div>
                </div>

                {/* Role-Specific Sub-Card (Matching Screenshots 2 & 3) */}
                {role === 'patient' && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label htmlFor="patient-date-of-birth" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        DATE OF BIRTH
                      </label>
                      <input
                        id="patient-date-of-birth"
                        type="date"
                        required
                        max={new Date().toISOString().slice(0, 10)}
                        value={dateOfBirth}
                        onChange={(event) => setDateOfBirth(event.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      />
                      <p className="mt-1 text-[11px] text-slate-500" aria-live="polite">
                        {calculateAge(dateOfBirth) === null ? 'Age will be calculated from your date of birth.' : `Age: ${calculateAge(dateOfBirth)} years`}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="patient-height" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        HEIGHT (CM)
                      </label>
                      <input
                        id="patient-height"
                        type="number"
                        required
                        min="1"
                        max="250"
                        step="0.1"
                        value={heightCm}
                        onChange={(event) => setHeightCm(event.target.value)}
                        placeholder="e.g. 165"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="patient-weight" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        WEIGHT (KG)
                      </label>
                      <input
                        id="patient-weight"
                        type="number"
                        required
                        min="0.1"
                        max="500"
                        step="0.1"
                        value={weightKg}
                        onChange={(event) => setWeightKg(event.target.value)}
                        placeholder="e.g. 62.5"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      />
                    </div>
                  </div>
                )}

                {role === 'doctor' && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="doctor-date-of-birth" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        DATE OF BIRTH
                      </label>
                      <input
                        id="doctor-date-of-birth"
                        type="date"
                        required
                        max={new Date().toISOString().slice(0, 10)}
                        value={dateOfBirth}
                        onChange={(event) => setDateOfBirth(event.target.value)}
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="doctor-gender" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        GENDER
                      </label>
                      <select
                        id="doctor-gender"
                        required
                        value={gender}
                        onChange={(event) => setGender(event.target.value)}
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      >
                        <option value="">Select gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="doctor-qualification" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        STUDY / QUALIFICATION
                      </label>
                      <input
                        id="doctor-qualification"
                        type="text"
                        required
                        minLength={2}
                        maxLength={255}
                        value={qualification}
                        onChange={(event) => setQualification(event.target.value)}
                        placeholder="e.g. MBBS, MD, MS, BDS"
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="doctor-passed-out-year" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        PASSED-OUT YEAR
                      </label>
                      <select
                        id="doctor-passed-out-year"
                        required
                        value={passedOutYear}
                        onChange={(event) => setPassedOutYear(event.target.value)}
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00738a]/30 focus:border-[#00738a]"
                      >
                        <option value="">Select year</option>
                        {Array.from({ length: new Date().getFullYear() - 1949 }, (_, index) => new Date().getFullYear() - index)
                          .map((year) => <option key={year} value={year}>{year}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                {/* Telemedicine & DPDP Consent Checkbox */}
                <div className="flex items-start space-x-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <input
                    type="checkbox"
                    id="consentCheck"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 text-[#00738a] rounded border-slate-300 focus:ring-[#00738a] cursor-pointer"
                  />
                  <label htmlFor="consentCheck" className="text-[11px] text-slate-600 leading-snug cursor-pointer select-none">
                    I consent to online telemedicine consultation according to the <strong className="text-slate-800 font-medium">Indian Telemedicine Practice Guidelines 2020</strong> and agree to the DPDP Act data privacy terms.
                  </label>
                </div>

                {/* Submit Button (Warm Amber Matching Screenshots 2 & 3) */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#d97706] hover:bg-[#b45309] disabled:opacity-60 text-white rounded-xl font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 mt-2"
                >
                  <span>{loading ? 'Submitting...' : role === 'doctor' ? 'Submit for Verification' : 'Complete Registration'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* Already registered? Sign In */}
            <div className="mt-5 text-center">
              <span className="text-xs text-slate-500">
                Already registered?{' '}
                <Link to="/login" className="text-[#00738a] font-bold hover:underline">
                  Sign In
                </Link>
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Register;
