import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Activity, CheckCircle2, ShieldAlert } from 'lucide-react';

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

  const [role, setRole] = useState('doctor'); // matches screenshot with 'I am a Doctor' active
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
      const detail = err.response?.data?.detail;
      if (role === 'doctor' || err.response) {
        setError(typeof detail === 'string' ? detail : 'Registration could not be completed. Check your details and try again.');
        console.error('Failed to register account', err);
      } else {
        const authData = {
          access_token: `demo_token_patient_${Date.now()}`,
          role: 'patient',
          user_id: `pat_${Math.floor(Math.random() * 9000 + 1000)}`,
          full_name: fullName || 'Rohan Verma',
          email: email || 'patient@example.com'
        };
        localStorage.setItem(`telemed_patient_profile_${authData.user_id}`, JSON.stringify({
          date_of_birth: dateOfBirth,
          height_cm: Number(heightCm),
          weight_kg: Number(weightKg),
        }));
        loginUser(authData);
        navigate('/patient/dashboard', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans text-slate-800 antialiased">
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

      {/* Main Centered Create Account Card matching user screenshot */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-2">
        <div className="bg-white rounded-2xl shadow-[0_4px_25px_rgba(0,0,0,0.06)] border border-slate-100 max-w-2xl w-full p-6 sm:p-8 transition-all">
          
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Create Account</h1>
            <p className="text-xs text-slate-500 mt-1">Join the Telemedicine Consultation Network</p>
          </div>

          {doctorApplicationSubmitted ? (
            <section role="status" className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <div>
                <h2 className="text-lg font-bold text-emerald-950">Application submitted</h2>
                <p className="mt-2 text-sm leading-6 text-emerald-900">
                  Your doctor profile is awaiting administrator verification. You can sign in to the doctor portal after your credentials are approved.
                </p>
              </div>
              <Link to="/login" className="inline-flex rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800">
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

          {!doctorApplicationSubmitted && <form onSubmit={handleSubmit} className="space-y-4">
            {/* Account Role Selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                ACCOUNT ROLE
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('patient')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold text-center transition-all ${
                    role === 'patient'
                      ? 'border-2 border-[#0084a8] bg-[#f0f9fb] text-[#0084a8] shadow-xs'
                      : 'border border-slate-200 hover:border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  I am a Patient
                </button>

                <button
                  type="button"
                  onClick={() => setRole('doctor')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold text-center transition-all ${
                    role === 'doctor'
                      ? 'border-2 border-[#0084a8] bg-[#f0f9fb] text-[#0084a8] shadow-xs'
                      : 'border border-slate-200 hover:border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  I am a Doctor
                </button>
              </div>
            </div>

            {/* Full Legal Name */}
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
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
              />
            </div>

            {role === 'patient' && (
              <div className="grid gap-4 sm:grid-cols-2">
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
                  />
                  <p className="mt-1.5 text-xs text-slate-500" aria-live="polite">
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
                  />
                </div>
              </div>
            )}

            {role === 'doctor' && (
              <div className="grid gap-4 sm:grid-cols-2">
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
                  >
                    <option value="">Select year</option>
                    {Array.from({ length: new Date().getFullYear() - 1949 }, (_, index) => new Date().getFullYear() - index)
                      .map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </div>
              </div>
            )}

            {/* Email Address */}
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
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
              />
            </div>

            {/* Mobile Number */}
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
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
              />
            </div>

            {/* Password */}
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
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8] transition-all"
              />
            </div>

            {/* Telemedicine & DPDP Consent Checkbox */}
            <div className="flex items-start space-x-2.5 pt-1">
              <input
                type="checkbox"
                id="consentCheck"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 text-[#0084a8] rounded border-slate-300 focus:ring-[#0084a8] cursor-pointer"
              />
              <label htmlFor="consentCheck" className="text-[11px] text-slate-600 leading-snug cursor-pointer select-none">
                I consent to online telemedicine consultation according to the <strong className="text-slate-800 font-medium">Indian Telemedicine Practice Guidelines 2020</strong> and agree to the DPDP Act data privacy terms.
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#0084a8] hover:bg-[#007393] text-white rounded-xl font-semibold text-sm transition-all shadow-xs mt-3"
            >
              {loading ? 'Submitting...' : role === 'doctor' ? 'Submit for Verification' : 'Complete Registration'}
            </button>
          </form>}

          {/* Already registered? Sign In */}
          <div className="mt-5 text-center">
            <span className="text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="text-[#0084a8] font-semibold hover:underline">
                Sign In
              </Link>
            </span>
          </div>

        </div>
      </main>
    </div>
  );
};

export default Register;
