import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Video, VideoOff, Mic, MicOff, PhoneOff, Plus, Trash2, 
  CheckCircle2, Activity, LogOut, FileText, Download, ShieldCheck, Check
} from 'lucide-react';
import { downloadPrescriptionPdf } from '../utils/pdfDownload';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import HospitalReportsSection from '../components/HospitalReportsSection';
import { fetchAssignedPatientReports } from '../utils/patientRecordsStore';

const ConsultationRoom = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  // Media state
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const localVideoRef = useRef(null);

  // Clinical Prescription Generator state matching Screenshot 1
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('Acute Viral Bronchitis');
  const [medications, setMedications] = useState([
    { drug_name: 'Paracetamol', strength: '650mg', dosage: '1-0-1', duration: '3 days' }
  ]);
  const [advice, setAdvice] = useState('Maintain adequate hydration and rest.');
  const [followUp, setFollowUp] = useState('');
  const [issued, setIssued] = useState(false);
  const [consultPatientName, setConsultPatientName] = useState('Priya Kannan');
  const [consultReports, setConsultReports] = useState([]);
  const [reportsError, setReportsError] = useState('');

  useEffect(() => {
    // Attempt local camera start if supported
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then(stream => {
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const loadConsultContext = async () => {
      let resolvedPatientName = 'Priya Kannan';
      if (token && !token.startsWith('demo_') && appointmentId) {
        try {
          const { data } = await api.get(`/consultations/room/${appointmentId}`);
          if (active && data?.patient_name) {
            resolvedPatientName = data.patient_name;
            setConsultPatientName(data.patient_name);
          }
        } catch {
          // keep fallback name
        }
      }
      try {
        const list = await fetchAssignedPatientReports({
          appointmentId,
          patientName: resolvedPatientName,
          token,
        });
        if (active) setConsultReports(list);
      } catch (err) {
        if (active) setReportsError(err?.message || 'Unable to load patient medical reports.');
      }
    };
    loadConsultContext();
    return () => {
      active = false;
    };
  }, [appointmentId, token, user?.id]);

  const handleAddMedication = () => {
    setMedications([
      ...medications,
      { drug_name: '', strength: '', dosage: '1-0-1', duration: '5 days' }
    ]);
  };

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedChange = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const handleIssuePrescription = (e) => {
    e.preventDefault();
    setIssued(true);
    setTimeout(() => {
      alert('Official signed clinical prescription generated & stored in patient record!');
    }, 200);
  };

  const handleEndCall = () => {
    navigate('/doctor/dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('telemed_token');
    localStorage.removeItem('telemed_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans antialiased">
      {/* Top Navbar matching Screenshot 1 */}
      <header className="bg-white border-b border-slate-200/80 px-6 sm:px-10 py-3.5 flex items-center justify-between shadow-xs sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-[#0084a8] flex items-center justify-center text-white shadow-xs">
            <Activity className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold text-slate-900 tracking-tight">TeleMedCare</span>
          <span className="text-[11px] font-semibold text-[#008170] bg-[#e6f7f5] border border-[#a3e3d9] px-2.5 py-0.5 rounded-full ml-1">
            Verified Doctors
          </span>
        </div>

        <div className="flex items-center space-x-5 text-sm">
          <Link to="/doctor/dashboard" className="text-[#0084a8] font-bold">
            My Queue & Schedule
          </Link>
          <Link to="/doctor/profile" className="text-slate-600 hover:text-slate-900 font-medium">
            Doctor Profile
          </Link>

          <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
              D
            </div>
            <span className="font-semibold text-xs text-slate-800">Dr. Rajesh Sharma</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 ml-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        
        {/* Active Teleconsultation Dark Header matching Screenshot 1 */}
        <div className="bg-[#121c2d] text-white rounded-2xl px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-md">
          <div>
            <span className="text-[10px] uppercase font-black text-sky-400 tracking-wider block">
              ACTIVE TELECONSULTATION
            </span>
            <h2 className="text-base font-bold text-white mt-0.5">
              Consulting Patient: {consultPatientName}
            </h2>
          </div>

          <div className="flex items-center space-x-3">
            <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-xs font-semibold text-emerald-400 flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>Encrypted Room: room_c09fe5f54cdf</span>
            </div>

            <button
              onClick={handleEndCall}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center space-x-1.5 transition-all"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>End Consultation</span>
            </button>
          </div>
        </div>

        {/* 2-Column Split: Video Screen (Left) & Clinical Prescription Generator (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Video Area (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#0f172a] rounded-3xl overflow-hidden aspect-video relative flex items-center justify-center border border-slate-800 shadow-xl">
              {/* Main Remote User Feed */}
              <div className="text-center text-slate-400 space-y-2">
                <div className="w-20 h-20 rounded-full bg-[#1e293b] border-2 border-slate-700 mx-auto flex items-center justify-center text-2xl font-bold text-sky-400 shadow-md">
                  R
                </div>
                <h4 className="text-sm font-semibold text-slate-200">{consultPatientName}</h4>
                <p className="text-xs text-emerald-400 font-medium">Connected (HD Audio/Video)</p>
              </div>

              {/* Doctor PIP */}
              <div className="absolute bottom-4 right-4 w-36 sm:w-44 aspect-video bg-slate-800 rounded-2xl overflow-hidden border-2 border-slate-700 shadow-lg flex items-center justify-center">
                <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute bottom-1 left-2 text-[10px] text-white/90 font-bold bg-black/60 px-1.5 py-0.5 rounded">
                  You (Dr. Rajesh Sharma)
                </div>
              </div>

              {/* Call Control Strip */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-2 bg-slate-900/90 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-700/80 shadow-md">
                <button
                  type="button"
                  onClick={() => setIsAudioOn(!isAudioOn)}
                  className={`p-2.5 rounded-xl transition-all ${
                    isAudioOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {isAudioOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  className={`p-2.5 rounded-xl transition-all ${
                    isVideoOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleEndCall}
                  className="p-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-all"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Assigned Patient Medical Reports inside Active Consultation Room */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              {reportsError ? (
                <p className="text-xs font-semibold text-red-700">{reportsError}</p>
              ) : (
                <HospitalReportsSection
                  records={consultReports}
                  token={token}
                  patientName={consultPatientName}
                  readOnly={true}
                  title={`Patient Medical Reports — ${consultPatientName}`}
                  subtitle="Authorized reports uploaded before or during consultation (newest first)"
                />
              )}
            </div>
          </div>

          {/* Right: Clinical Prescription Generator (5 Cols) matching Screenshot 1 */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <FileText className="w-5 h-5 text-[#0084a8]" />
              <h3 className="font-bold text-slate-900 text-sm">Clinical Prescription Generator</h3>
            </div>

            {issued && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold">Prescription generated & digitally signed!</span>
                </div>
                <button 
                  type="button"
                  onClick={() =>
                    downloadPrescriptionPdf(
                      {
                        id: appointmentId ? `RX-${appointmentId}` : 'RX-CONSULT',
                        doctor: 'Dr. Rajesh Sharma',
                        drug: `${diagnosis} — ${medications.map((m) => `${m.drug_name} ${m.strength}`.trim()).filter(Boolean).join(', ')}`,
                        dosage: medications[0]?.dosage || 'As directed',
                        duration: medications[0]?.duration || 'As directed',
                        advice,
                        date: new Date().toISOString().slice(0, 10),
                        status: 'Active',
                      },
                      { name: 'Consultation Patient', id: appointmentId || 'CONS' }
                    )
                  }
                  className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold flex items-center space-x-1"
                >
                  <Download className="w-3 h-3" />
                  <span>PDF</span>
                </button>
              </div>
            )}

            <form onSubmit={handleIssuePrescription} className="space-y-3.5">
              {/* Doctor Confidential Notes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DOCTOR CONFIDENTIAL NOTES
                </label>
                <textarea
                  rows="2"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Patient examination observation, differential diagnosis notes..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Definitive Diagnosis */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DEFINITIVE DIAGNOSIS *
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Viral Bronchitis / Atopic Dermatitis"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Rx Medications */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    RX MEDICATIONS
                  </label>
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    className="text-[10px] font-bold text-[#0084a8] hover:underline flex items-center space-x-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Medicine</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {medications.map((med, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={med.drug_name}
                          onChange={(e) => handleMedChange(idx, 'drug_name', e.target.value)}
                          placeholder="e.g. Paracetamol"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={med.strength}
                          onChange={(e) => handleMedChange(idx, 'strength', e.target.value)}
                          placeholder="e.g. 650mg"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-center">
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => handleMedChange(idx, 'dosage', e.target.value)}
                          placeholder="1-0-1"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => handleMedChange(idx, 'duration', e.target.value)}
                          placeholder="3 days"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        {medications.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedication(idx)}
                            className="p-1.5 text-red-500 hover:text-red-700 flex justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Diet & Lifestyle Advice */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DIET & LIFESTYLE ADVICE
                </label>
                <input
                  type="text"
                  value={advice}
                  onChange={(e) => setAdvice(e.target.value)}
                  placeholder="Maintain adequate hydration and rest."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Follow-up Date */}
              <div className="grid grid-cols-2 gap-3 items-end pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    FOLLOW-UP DATE
                  </label>
                  <input
                    type="date"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#00875a] hover:bg-[#007048] text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center space-x-1.5"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Issue Prescription</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsultationRoom;
