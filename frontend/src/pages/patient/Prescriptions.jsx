import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { FileText, Download, Calendar, User, Stethoscope, Pill } from 'lucide-react';

const PatientPrescriptions = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/prescriptions/patient/my-prescriptions');
      setPrescriptions(res.data);
    } catch (err) {
      setError('We could not load your prescriptions. Please try again.');
      console.error('Failed to load patient prescriptions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async (rx) => {
    try {
      const response = await api.get(rx.pdf_url.replace(/^\/api\/v1/, ''), {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Prescription_${rx.id.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (downloadErr) {
      setError('Could not download the prescription PDF. Please try again.');
      console.error('Failed to download prescription PDF', downloadErr);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Medical Prescriptions & Health Records</h1>
        <p className="text-sm text-slate-500">Official digitally signed prescriptions from your teleconsultations</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading your prescriptions...</div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>
      ) : prescriptions.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No prescriptions found</h3>
          <p className="text-xs text-slate-400">Prescriptions issued by doctors during consultations will be archived here.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {prescriptions.map((rx) => (
            <div key={rx.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                    <Stethoscope className="w-4 h-4 text-sky-600" />
                    <span>Dr. {rx.doctor?.user?.full_name}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Reg No: {rx.doctor?.medical_license_number} ({rx.doctor?.license_council})
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(rx.created_at).toLocaleDateString()}</span>
                  </span>
                  {rx.pdf_url && (
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(rx)}
                      className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-xs font-semibold flex items-center space-x-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Clinical Diagnosis:</span>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">{rx.diagnosis}</p>
              </div>

              {/* Medication Table */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Prescribed Medicines (Rx):</span>
                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 uppercase font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Medicine</th>
                        <th className="py-2.5 px-3">Dosage</th>
                        <th className="py-2.5 px-3">Duration</th>
                        <th className="py-2.5 px-3">Instructions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rx.medications.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-100/50">
                          <td className="py-2 px-3 font-bold text-slate-900">{item.drug_name} {item.strength}</td>
                          <td className="py-2 px-3 text-slate-700">{item.dosage}</td>
                          <td className="py-2 px-3 text-slate-700">{item.duration}</td>
                          <td className="py-2 px-3 text-slate-600 italic">{item.instructions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {rx.advice_and_diet && (
                <div className="bg-amber-50/50 p-3 rounded-2xl border border-amber-100 text-xs">
                  <span className="font-bold text-amber-800">Diet & Lifestyle Advice: </span>
                  <span className="text-amber-900">{rx.advice_and_diet}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientPrescriptions;
