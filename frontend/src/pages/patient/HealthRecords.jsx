import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileHeart, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import HospitalReportsSection from '../../components/HospitalReportsSection';
import { fetchHospitalRecords } from '../../utils/patientRecordsStore';

const emptyProfile = {
  date_of_birth: '',
  gender: '',
  height_cm: '',
  weight_kg: '',
  blood_group: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  allergies: '',
  chronic_conditions: '',
};

const PatientRecords = () => {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [hospitalRecords, setHospitalRecords] = useState([]);
  const isDemo = token?.startsWith('demo_');

  const refreshHospitalRecords = useCallback(async () => {
    const recs = await fetchHospitalRecords(user?.id, token);
    setHospitalRecords(recs);
  }, [user?.id, token]);

  useEffect(() => {
    refreshHospitalRecords();
    const onUpdated = () => refreshHospitalRecords();
    window.addEventListener('telemed_patient_data_updated', onUpdated);
    return () => window.removeEventListener('telemed_patient_data_updated', onUpdated);
  }, [refreshHospitalRecords]);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        if (isDemo) {
          const savedProfile = localStorage.getItem(`telemed_patient_profile_${user?.id}`);
          if (active && savedProfile) setProfile({ ...emptyProfile, ...JSON.parse(savedProfile) });
          return;
        }

        const { data } = await api.get('/patients/profile');
        if (active) setProfile({ ...emptyProfile, ...data });
      } catch (loadError) {
        if (active) setError('Could not load your health profile. Please try again.');
        console.error('Failed to load patient health profile', loadError);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [isDemo, user?.id]);

  const updateField = (event) => {
    setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
    setMessage('');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (isDemo) {
        localStorage.setItem(`telemed_patient_profile_${user?.id}`, JSON.stringify(profile));
        setMessage('Health profile saved in this browser for the demo account.');
      } else {
        const { data } = await api.put('/patients/profile', profile);
        setProfile({ ...emptyProfile, ...data });
        setMessage('Your health profile was updated.');
      }
    } catch (saveError) {
      setError('Could not save your health profile. Please try again.');
      console.error('Failed to save patient health profile', saveError);
    } finally {
      setSaving(false);
    }
  };

  const textFieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';
  const labelClass = 'block text-xs font-semibold text-slate-600';

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Your care information</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Health records</h1>
        <p className="mt-1 text-sm text-slate-500">Keep key health and emergency details available to your care team.</p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-teal-700" />
        <div>
          <p className="text-sm font-bold text-teal-950">Your information stays in your patient profile</p>
          <p className="mt-1 text-xs leading-5 text-teal-900/80">
            Share accurate details with your clinician. In demo mode, changes are saved only in this browser.
          </p>
        </div>
      </div>

      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{message}</div>}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={saveProfile} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading your health profile...</p>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><FileHeart className="h-5 w-5" /></span>
              <div>
                <h2 className="font-bold text-slate-900">Personal health details</h2>
                <p className="mt-0.5 text-xs text-slate-500">Fields are optional; add only information you want to maintain.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className={labelClass}>
                Date of birth
                <input type="date" name="date_of_birth" value={profile.date_of_birth || ''} onChange={updateField} className={textFieldClass} />
              </label>
              <label className={labelClass}>
                Height (cm)
                <input type="number" name="height_cm" min="1" max="250" step="0.1" value={profile.height_cm || ''} onChange={updateField} placeholder="e.g. 165" className={textFieldClass} />
              </label>
              <label className={labelClass}>
                Weight (kg)
                <input type="number" name="weight_kg" min="0.1" max="500" step="0.1" value={profile.weight_kg || ''} onChange={updateField} placeholder="e.g. 62.5" className={textFieldClass} />
              </label>
              <label className={labelClass}>
                Gender
                <select name="gender" value={profile.gender || ''} onChange={updateField} className={textFieldClass}>
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className={labelClass}>
                Blood group
                <select name="blood_group" value={profile.blood_group || ''} onChange={updateField} className={textFieldClass}>
                  <option value="">Select blood group</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group} value={group}>{group}</option>)}
                </select>
              </label>
              <label className={labelClass}>
                Allergies
                <input name="allergies" value={profile.allergies || ''} onChange={updateField} placeholder="List known allergies" className={textFieldClass} />
              </label>
              <label className={labelClass}>
                Emergency contact name
                <input name="emergency_contact_name" value={profile.emergency_contact_name || ''} onChange={updateField} placeholder="Contact name" className={textFieldClass} />
              </label>
              <label className={labelClass}>
                Emergency contact phone
                <input name="emergency_contact_phone" type="tel" value={profile.emergency_contact_phone || ''} onChange={updateField} placeholder="+91 00000 00000" className={textFieldClass} />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Chronic conditions and ongoing care
                <textarea name="chronic_conditions" rows="4" value={profile.chronic_conditions || ''} onChange={updateField} placeholder="List any conditions your care team should know about" className={textFieldClass} />
              </label>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60">
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save health details'}
              </button>
            </div>
          </>
        )}
      </form>

      <HospitalReportsSection
        records={hospitalRecords}
        userId={user?.id}
        token={token}
        patientName={user?.fullName || 'Patient'}
        onRecordsChanged={refreshHospitalRecords}
      />
    </div>
  );
};

export default PatientRecords;
