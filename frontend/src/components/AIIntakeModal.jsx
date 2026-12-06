import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, Languages } from 'lucide-react';

const AIIntakeModal = ({ isOpen, onClose, onComplete }) => {
  const [complaint, setComplaint] = useState('');
  const [duration, setDuration] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [conditions, setConditions] = useState('');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setAnalysisResult(null);
      setRequestError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    setLoading(true);
    setRequestError('');
    try {
      const res = await api.post('/ai/intake-summary', {
        chief_complaint: complaint,
        duration: duration,
        symptoms_description: symptoms,
        existing_conditions: conditions,
        preferred_language: language,
      });
      setAnalysisResult(res.data);
    } catch (err) {
      setRequestError('The pre-visit service is unavailable. Your answers were not attached; you can still search for a doctor.');
      console.error('Failed to create pre-visit symptom brief', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProceed = () => {
    onComplete(analysisResult);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 to-cyan-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-white/10 rounded-xl">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Guided pre-visit intake</h3>
              <p className="text-xs text-teal-100">Backend-assisted symptom summary</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close intake" className="text-white/80 hover:text-white text-xl leading-none">&times;</button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {!analysisResult ? (
            <form onSubmit={handleRunAnalysis} className="space-y-4">
              <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 text-xs text-teal-950 flex items-start space-x-2">
                <span className="font-bold text-teal-700">Important:</span>
                <span>This tool uses a limited keyword screen to organize a clinician brief. It is not an AI diagnosis and cannot rule out an emergency. In demo mode, avoid entering real health information; the brief is stored in this browser with the demo booking.</span>
              </div>
              {requestError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800">{requestError}</div>}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Preferred Language</label>
                <div className="flex items-center space-x-2">
                  <Languages className="w-4 h-4 text-slate-400" />
                  <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">हिंदी (Hindi)</option>
                    <option value="Tamil">தமிழ் (Tamil)</option>
                    <option value="Telugu">తెలుగు (Telugu)</option>
                    <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Chief Health Complaint</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Skin rash on forearms, persistent fever, chest heaviness..."
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Duration of Problem</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. 3 days, 2 weeks, started today morning..."
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Detailed Description of Symptoms</label>
                <textarea 
                  rows="3"
                  placeholder="Describe your pain level, triggers, or what makes it better or worse..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Pre-existing Medical Conditions / Allergies</label>
                <input 
                  type="text" 
                  placeholder="e.g. Diabetes, High BP, Asthma, Penicillin allergy (optional)"
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-medium text-sm transition-all shadow-md flex items-center justify-center space-x-2"
                >
                  {loading ? (
                    <span>Analyzing clinical intake...</span>
                  ) : (
                    <>
                      <span>Create symptom brief</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {analysisResult.has_red_flags ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-2">
                  <div className="flex items-center space-x-2 text-red-700 font-bold">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    <span>EMERGENCY ADVICE - URGENT ACTION</span>
                  </div>
                  <p className="text-xs font-medium leading-relaxed">
                    {analysisResult.emergency_warning}
                  </p>
                  <p className="text-xs font-bold text-red-800">
                    This keyword alert may be incomplete or incorrect. If you feel seriously unwell, call 112/108 or go to your nearest emergency department now; do not wait for an online appointment.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center space-x-2 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>No configured warning keywords were found. This limited screen cannot assess your health or rule out an emergency.</span>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clinician brief from your answers:</span>
                <pre className="text-xs font-sans text-slate-700 whitespace-pre-wrap bg-white p-3 rounded-lg border border-slate-200">
                  {analysisResult.clinical_summary_for_doctor}
                </pre>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAnalysisResult(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Edit Answers
                </button>
                {analysisResult.has_red_flags ? (
                  <button type="button" onClick={onClose} className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-semibold shadow-md">
                    Close intake
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleProceed}
                    className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-semibold shadow-md"
                  >
                    Attach brief & continue
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIIntakeModal;
