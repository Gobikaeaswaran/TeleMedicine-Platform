import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { ShieldCheck, Check, X, FileText, UserCheck } from 'lucide-react';

const DoctorVerification = () => {
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionNotes, setActionNotes] = useState({});

  useEffect(() => {
    fetchPendingDoctors();
  }, []);

  const fetchPendingDoctors = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/doctors/pending');
      setPendingDoctors(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (docId, action) => {
    try {
      await api.patch(`/admin/doctors/${docId}/verify?action=${action}&notes=${encodeURIComponent(actionNotes[docId] || '')}`);
      alert(`Doctor credentials marked as ${action.toUpperCase()}`);
      fetchPendingDoctors();
    } catch (err) {
      console.error(err);
      alert('Failed to process doctor verification');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <span>Doctor Credential & KYC Verification Workbench</span>
        </h1>
        <p className="text-sm text-slate-500">
          Enforce Indian Medical Council / National Medical Commission (NMC) compliance checks before doctors can consult patients.
        </p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading pending verifications...</div>
      ) : pendingDoctors.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <UserCheck className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Verification Queue Clear</h3>
          <p className="text-xs text-slate-400">No doctor onboarding credentials pending review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingDoctors.map((doc) => (
            <div key={doc.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{doc.user?.full_name}</h3>
                  <p className="text-xs text-slate-500">{doc.user?.email} • {doc.user?.phone_number}</p>
                </div>
                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold">
                  Verification Pending
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Speciality</span>
                  <span className="text-slate-800 font-semibold">{doc.speciality?.name || 'Not selected'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Medical Council</span>
                  <span className="text-slate-800 font-semibold">{doc.license_council}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Registration Number</span>
                  <span className="text-sky-700 font-bold font-mono">{doc.medical_license_number}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Degrees & Qualifications</span>
                  <span className="text-slate-800 font-semibold">{doc.qualifications}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Date of Birth</span>
                  <span className="text-slate-800 font-semibold">{doc.date_of_birth || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Gender</span>
                  <span className="text-slate-800 font-semibold">{doc.gender || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase">Passed-out Year</span>
                  <span className="text-slate-800 font-semibold">{doc.passed_out_year || 'Not provided'}</span>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Verification inspection notes (e.g. Verified against state medical registry)..."
                  value={actionNotes[doc.id] || ''}
                  onChange={(e) => setActionNotes({ ...actionNotes, [doc.id]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  onClick={() => handleAction(doc.id, 'reject')}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold border border-red-200 flex items-center space-x-1"
                >
                  <X className="w-4 h-4" />
                  <span>Reject</span>
                </button>
                <button
                  onClick={() => handleAction(doc.id, 'verify')}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center space-x-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Approve & Verify Doctor</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DoctorVerification;
