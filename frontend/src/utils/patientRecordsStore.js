import api from '../services/api.js';
import { createSimplePdfBlob, triggerBlobDownload } from './pdfDownload.js';

export const REPORT_CATEGORIES = [
  'Blood Test',
  'X-Ray',
  'MRI',
  'CT Scan',
  'Prescription',
  'Lab Report',
  'Other',
];

export const ALLOWED_REPORT_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
export const ALLOWED_REPORT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
export const MAX_REPORT_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const validateReportFile = (file) => {
  if (!file) {
    return { valid: false, error: 'Please choose or drop a PDF, JPG, JPEG, or PNG medical report file.' };
  }
  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExt = ALLOWED_REPORT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return { valid: false, error: 'Unsupported file format. Only PDF, JPG, JPEG, and PNG files are allowed.' };
  }
  const mime = (file.type || '').toLowerCase();
  if (mime && !ALLOWED_REPORT_MIME_TYPES.includes(mime)) {
    return { valid: false, error: 'Invalid file MIME type. Only PDF, JPG, JPEG, and PNG files are allowed.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }
  if (file.size > MAX_REPORT_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File size exceeds the 10 MB maximum limit.' };
  }
  return { valid: true };
};

export const sortReportsNewestFirst = (list = []) => {
  return [...list].sort((a, b) => {
    const dateA = a?.report_date || (a?.created_at || '').slice(0, 10) || '';
    const dateB = b?.report_date || (b?.created_at || '').slice(0, 10) || '';
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return String(b?.created_at || '').localeCompare(String(a?.created_at || ''));
  });
};

const DEFAULT_DEMO_PROFILE = {
  blood_group: 'B+',
  height_cm: '164',
  weight_kg: '61',
  gender: 'female',
  date_of_birth: '1996-05-14',
  abha_id: '91-4821-7392-1104',
  marital_status: 'Married',
  occupation: 'Software Engineer',
  preferred_language: 'English',
  phone: '+91 98401 44512',
  alternate_phone: '+91 98401 44590',
  address_line: '42 Cathedral Road, Gopalapuram',
  city: 'Chennai',
  state: 'Tamil Nadu',
  pincode: '600086',
  blood_pressure: '118/76 mmHg',
  heart_rate_bpm: '72',
  blood_sugar: '98 mg/dL (FBS) • HbA1c 5.6%',
  temperature_f: '98.4',
  spo2: '99%',
  allergies: 'Penicillin (Moderate skin rash)',
  chronic_conditions: 'Mild Seasonal Allergic Rhinitis',
  current_medications: 'Vitamin D3 60,000 IU (Weekly), Cetirizine 10mg PRN',
  past_surgeries: 'Appendectomy (2018) — Uncomplicated',
  family_history: 'Father: Type 2 Diabetes • Mother: Mild Hypertension',
  vaccinations: 'COVID-19 (3 doses), Tetanus Toxoid (2023), Influenza (2024)',
  smoking_status: 'Non-smoker',
  alcohol_use: 'Occasional / Social',
  diet_preference: 'Vegetarian',
  exercise_level: 'Moderate (3–4 days/week)',
  sleep_hours: '7.5',
  emergency_contact_name: 'Karthik Kannan',
  emergency_contact_relation: 'Spouse',
  emergency_contact_phone: '+91 98401 77820',
  secondary_emergency_contact: 'Meenakshi Sundaram (Mother) • +91 94440 22190',
  insurance_provider: 'Star Health Family Optima',
  insurance_policy_no: 'SH-IND-2024-884120',
  insurance_valid_till: '2026-08-31',
  sum_insured: '₹10,00,000',
  preferred_pharmacy: 'Apollo Pharmacy, Cathedral Road, Chennai',
  preferred_lab: 'Dr. Lal PathLabs — Nungambakkam',
  primary_care_doctor: 'Dr. Rajesh Sharma (General Medicine)',
  organ_donor: 'Registered',
};

const DEFAULT_DEMO_RECORDS = [
  {
    id: 'EXT-8810',
    title: 'Comprehensive Lipid Profile',
    record_type: 'Lab Report',
    hospital_name: 'Dr. Lal PathLabs',
    doctor_name: 'Dr. Rajesh Sharma',
    report_date: '2026-11-12',
    notes: 'Total Cholesterol: 185 mg/dL (Normal), Triglycerides: 140 mg/dL',
    original_filename: 'Lipid_Profile_Summary.pdf',
    file_name: 'Lipid_Profile_Summary.pdf',
    mime_type: 'application/pdf',
    file_size_bytes: 18420,
    created_at: '2026-11-12T09:00:00Z',
    source: 'external',
  },
  {
    id: 'EXT-8799',
    title: 'Fasting Blood Glucose & HbA1c',
    record_type: 'Blood Test',
    hospital_name: 'Thyrocare Technologies',
    doctor_name: 'Dr. Rajesh Sharma',
    report_date: '2026-11-10',
    notes: 'FBS: 98 mg/dL (Normal), HbA1c: 5.6% (Normal)',
    original_filename: 'Glucose_HbA1c_Report.pdf',
    file_name: 'Glucose_HbA1c_Report.pdf',
    mime_type: 'application/pdf',
    file_size_bytes: 15240,
    created_at: '2026-11-10T09:00:00Z',
    source: 'external',
  },
];

const DEMO_DOCTOR_PATIENT_REPORTS = {
  'Sarah Johnson': [
    {
      id: 'DOC-PAT-101',
      title: '24-Hour Ambulatory Blood Pressure Profile',
      record_type: 'Lab Report',
      hospital_name: 'Apollo Heart Institute',
      doctor_name: 'Dr. Rajesh Sharma',
      report_date: '2026-11-18',
      notes: 'Mean daytime BP 124/78 mmHg; nighttime dipping preserved. Adhering to Lisinopril 10mg.',
      original_filename: 'Ambulatory_BP_Sarah.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 24500,
      created_at: '2026-11-18T10:15:00Z',
    },
    {
      id: 'DOC-PAT-102',
      title: 'Resting 12-Lead ECG & Chest X-Ray',
      record_type: 'X-Ray',
      hospital_name: 'Fortis Diagnostics',
      doctor_name: 'Dr. Rajesh Sharma',
      report_date: '2026-11-05',
      notes: 'Normal sinus rhythm (74 bpm). Lung fields clear; normal cardiothoracic ratio.',
      original_filename: 'Chest_XRay_Sarah.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 31200,
      created_at: '2026-11-05T14:30:00Z',
    },
  ],
  'Michael Chen': [
    {
      id: 'DOC-PAT-201',
      title: 'HbA1c & Renal Function Blood Test',
      record_type: 'Blood Test',
      hospital_name: 'Max Super Speciality Lab',
      doctor_name: 'Dr. Rajesh Sharma',
      report_date: '2026-11-20',
      notes: 'HbA1c: 6.4%, Fasting Glucose: 112 mg/dL, Creatinine: 0.9 mg/dL.',
      original_filename: 'HbA1c_Michael_Chen.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 19800,
      created_at: '2026-11-20T09:10:00Z',
    },
  ],
  'Priya Gupta': [
    {
      id: 'DOC-PAT-301',
      title: '24-Hour Holter Monitor Rhythm Report',
      record_type: 'Lab Report',
      hospital_name: 'Narayana Health Diagnostics',
      doctor_name: 'Dr. Rajesh Sharma',
      report_date: '2026-11-19',
      notes: 'Occasional isolated PACs; no sustained supraventricular or ventricular tachycardia.',
      original_filename: 'Holter_Priya_Gupta.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 28400,
      created_at: '2026-11-19T16:45:00Z',
    },
  ],
};

const isDemoToken = (token) => !token || token.startsWith('demo_');

const profileKey = (userId) => `telemed_patient_profile_${userId || 'guest'}`;
const recordsKey = (userId) => `telemed_patient_external_reports_${userId || 'guest'}`;
const SHARED_PATIENT_REPORTS_KEY = 'telemed_shared_patient_reports_index';

const syncSharedPatientReportsIndex = (patientName, records) => {
  if (!patientName) return;
  try {
    const existing = JSON.parse(localStorage.getItem(SHARED_PATIENT_REPORTS_KEY) || '{}');
    existing[patientName.toLowerCase()] = records;
    localStorage.setItem(SHARED_PATIENT_REPORTS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
};

export const emitPatientDataUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('telemed_patient_data_updated'));
  }
};

export const computeBmi = (heightCm, weightKg) => {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!h || !w || h <= 0 || w <= 0) return null;
  const meters = h / 100;
  const bmi = w / (meters * meters);
  return Number(bmi.toFixed(1));
};

export const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

export const fetchPatientClinicalProfile = async (userId, token) => {
  let localCached = {};
  try {
    const raw = localStorage.getItem(profileKey(userId));
    if (raw) localCached = JSON.parse(raw) || {};
  } catch {
    // Ignore parse failure
  }

  if (!isDemoToken(token)) {
    try {
      const { data } = await api.get('/patients/profile');
      return { ...DEFAULT_DEMO_PROFILE, ...localCached, ...data };
    } catch {
      // Fallback to localStorage
    }
  }

  return { ...DEFAULT_DEMO_PROFILE, ...localCached };
};

export const savePatientClinicalProfile = async (userId, token, profileData) => {
  const clean = {
    ...profileData,
    height_cm: profileData.height_cm ? Number(profileData.height_cm) : null,
    weight_kg: profileData.weight_kg ? Number(profileData.weight_kg) : null,
    date_of_birth: profileData.date_of_birth || null,
    gender: profileData.gender || null,
  };

  try {
    localStorage.setItem(profileKey(userId), JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }

  if (!isDemoToken(token)) {
    try {
      const { data } = await api.put('/patients/profile', clean);
      const merged = { ...clean, ...data };
      emitPatientDataUpdated();
      return merged;
    } catch {
      // Fallback to localStorage
    }
  }

  emitPatientDataUpdated();
  return clean;
};

export const fetchHospitalRecords = async (userId, token) => {
  if (!isDemoToken(token)) {
    try {
      const { data } = await api.get('/patients/records');
      if (Array.isArray(data)) return sortReportsNewestFirst(data);
    } catch {
      // Fallback to localStorage if backend is unreachable
    }
  }

  try {
    const raw = localStorage.getItem(recordsKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return sortReportsNewestFirst(parsed);
    }
  } catch {
    // Ignore parse error
  }
  return sortReportsNewestFirst(DEFAULT_DEMO_RECORDS);
};

export const addHospitalRecord = async (userId, token, payload) => {
  const { title, record_type, hospital_name, doctor_name, report_date, notes, description, file, patientName } = payload;

  const validation = validateReportFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const finalNotes = (description !== undefined ? description : notes) || '';
  const finalTitle = (title || '').trim() || file.name.replace(/\.[^/.]+$/, '') || 'Medical Report';

  if (!isDemoToken(token)) {
    try {
      const formData = new FormData();
      formData.append('title', finalTitle);
      formData.append('record_type', record_type || 'Lab Report');
      if (hospital_name) formData.append('hospital_name', hospital_name.trim());
      if (doctor_name) formData.append('doctor_name', doctor_name.trim());
      if (report_date) formData.append('report_date', report_date);
      if (finalNotes.trim()) formData.append('notes', finalNotes.trim());
      formData.append('file', file);

      const { data } = await api.post('/patients/records', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      emitPatientDataUpdated();
      return data;
    } catch (err) {
      if (err.response) {
        const msg = err.response?.data?.detail || 'Failed to upload medical report.';
        throw new Error(typeof msg === 'string' ? msg : 'Invalid medical report upload.');
      }
      // Network offline -> fall back to local demo persistence
    }
  }

  let dataUrl = '';
  if (file && file.size <= 3 * 1024 * 1024) {
    try {
      dataUrl = await readFileAsDataUrl(file);
    } catch {
      dataUrl = '';
    }
  }

  const newRecord = {
    id: `EXT-${Date.now().toString().slice(-6)}`,
    title: finalTitle,
    record_type: record_type || 'Lab Report',
    hospital_name: hospital_name?.trim() || 'External Hospital',
    doctor_name: doctor_name?.trim() || '',
    report_date: report_date || new Date().toISOString().slice(0, 10),
    notes: finalNotes.trim(),
    original_filename: file.name,
    file_name: file.name,
    mime_type: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
    file_size_bytes: file.size || 0,
    file_data_url: dataUrl,
    created_at: new Date().toISOString(),
    source: 'external',
  };

  const existing = await fetchHospitalRecords(userId, null);
  const updated = sortReportsNewestFirst([newRecord, ...existing]);
  try {
    localStorage.setItem(recordsKey(userId), JSON.stringify(updated));
    syncSharedPatientReportsIndex(patientName, updated);
  } catch {
    const trimmed = sortReportsNewestFirst([{ ...newRecord, file_data_url: '' }, ...existing]);
    localStorage.setItem(recordsKey(userId), JSON.stringify(trimmed));
    syncSharedPatientReportsIndex(patientName, trimmed);
  }
  emitPatientDataUpdated();
  return newRecord;
};

export const updateHospitalRecord = async (userId, token, recordId, payload) => {
  const cleanPayload = {
    title: payload.title?.trim(),
    record_type: payload.record_type,
    hospital_name: payload.hospital_name?.trim() || null,
    doctor_name: payload.doctor_name?.trim() || null,
    report_date: payload.report_date || null,
    notes: (payload.description !== undefined ? payload.description : payload.notes)?.trim() || null,
  };

  if (!isDemoToken(token)) {
    try {
      const { data } = await api.put(`/patients/records/${recordId}`, cleanPayload);
      emitPatientDataUpdated();
      return data;
    } catch (err) {
      if (err.response) {
        const msg = err.response?.data?.detail || 'Could not update medical report.';
        throw new Error(typeof msg === 'string' ? msg : 'Update failed.');
      }
    }
  }

  const existing = await fetchHospitalRecords(userId, null);
  const updated = sortReportsNewestFirst(
    existing.map((item) =>
      item.id === recordId
        ? { ...item, ...cleanPayload, updated_at: new Date().toISOString() }
        : item
    )
  );
  try {
    localStorage.setItem(recordsKey(userId), JSON.stringify(updated));
    syncSharedPatientReportsIndex(payload.patientName, updated);
  } catch {
    // Ignore storage errors
  }
  emitPatientDataUpdated();
  return updated.find((item) => item.id === recordId);
};

export const deleteHospitalRecord = async (userId, token, recordId, patientName = '') => {
  if (!isDemoToken(token)) {
    try {
      await api.delete(`/patients/records/${recordId}`);
      emitPatientDataUpdated();
      return true;
    } catch (err) {
      if (err.response) {
        const msg = err.response?.data?.detail || 'Could not delete medical report.';
        throw new Error(typeof msg === 'string' ? msg : 'Delete failed.');
      }
    }
  }

  const existing = await fetchHospitalRecords(userId, null);
  const updated = existing.filter((item) => item.id !== recordId);
  try {
    localStorage.setItem(recordsKey(userId), JSON.stringify(updated));
    syncSharedPatientReportsIndex(patientName, updated);
  } catch {
    // Ignore
  }
  emitPatientDataUpdated();
  return true;
};

export const fetchReportPreviewUrl = async (record, token) => {
  if (!record) return null;
  if (record.file_data_url) {
    return { url: record.file_data_url, revoke: false };
  }
  if (!isDemoToken(token) && record.id) {
    try {
      const response = await api.get(`/patients/records/${record.id}/file?inline=true`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(
        new Blob([response.data], { type: record.mime_type || 'application/pdf' })
      );
      return { url: blobUrl, revoke: true };
    } catch {
      return null;
    }
  }
  return null;
};

export const fetchAssignedPatientReports = async ({ appointmentId, patientId, patientName, token }) => {
  if (!isDemoToken(token)) {
    try {
      if (appointmentId && !String(appointmentId).startsWith('apt-') && !String(appointmentId).startsWith('APT-')) {
        const { data } = await api.get(`/appointments/${appointmentId}/reports`);
        if (Array.isArray(data)) return sortReportsNewestFirst(data);
      }
      if (patientId && !String(patientId).startsWith('PAT-')) {
        const { data } = await api.get(`/doctors/patients/${patientId}/reports`);
        if (Array.isArray(data)) return sortReportsNewestFirst(data);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        throw new Error(err.response?.data?.detail || 'Not authorized to view this patient’s reports.');
      }
    }
  }

  // Demo mode: check shared patient uploads first, then seeded assigned patient demo reports
  if (patientName) {
    try {
      const index = JSON.parse(localStorage.getItem(SHARED_PATIENT_REPORTS_KEY) || '{}');
      const shared = index[patientName.toLowerCase()];
      if (Array.isArray(shared)) return sortReportsNewestFirst(shared);
    } catch {
      // ignore
    }
    if (patientName.toLowerCase().includes('priya kannan')) {
      const demoPriya = await fetchHospitalRecords('pat_2841', null);
      if (demoPriya.length > 0) return sortReportsNewestFirst(demoPriya);
    }
    if (DEMO_DOCTOR_PATIENT_REPORTS[patientName]) {
      return sortReportsNewestFirst(DEMO_DOCTOR_PATIENT_REPORTS[patientName]);
    }
  }
  return [];
};

export const downloadHospitalRecord = async (record, token, patientName = 'Patient') => {
  const safeName = `${String(record.title || 'Hospital_Report').replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  if (!isDemoToken(token) && record.file_path) {
    try {
      const response = await api.get(`/patients/records/${record.id}/download`, {
        responseType: 'blob',
      });
      const ext = record.file_path.includes('.') ? record.file_path.slice(record.file_path.lastIndexOf('.')) : '.pdf';
      triggerBlobDownload(new Blob([response.data], { type: record.mime_type || 'application/octet-stream' }), `${safeName}${ext}`);
      return;
    } catch {
      // Fall through
    }
  }

  if (record.file_data_url) {
    const link = document.createElement('a');
    link.href = record.file_data_url;
    link.download = record.file_name || `${safeName}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  const lines = [
    'TeleMedCare - Patient External Hospital Record',
    `Patient: ${patientName}`,
    `Document Title: ${record.title}`,
    `Category: ${record.record_type}`,
    `Hospital / Clinic: ${record.hospital_name || 'External Hospital'}`,
    `Treating Doctor: ${record.doctor_name || 'Not specified'}`,
    `Report Date: ${record.report_date || (record.created_at || '').slice(0, 10)}`,
    '------------------------------------------------------------',
    `Clinical Notes / Findings: ${record.notes || 'Attached record summary'}`,
  ];
  triggerBlobDownload(createSimplePdfBlob(lines), `${safeName}.pdf`);
};

export const buildClinicalContextBrief = (profile, records = []) => {
  const parts = [];
  if (profile?.blood_group) parts.push(`Blood Group: ${profile.blood_group}`);
  if (profile?.allergies) parts.push(`Allergies: ${profile.allergies}`);
  if (profile?.chronic_conditions) parts.push(`Conditions: ${profile.chronic_conditions}`);
  const bmi = computeBmi(profile?.height_cm, profile?.weight_kg);
  if (bmi) parts.push(`BMI: ${bmi}`);
  if (records.length > 0) {
    const latest = records
      .slice(0, 3)
      .map((r) => `${r.title} (${r.record_type}${r.hospital_name ? `, ${r.hospital_name}` : ''})`)
      .join('; ');
    parts.push(`Previous Hospital Reports: ${latest}`);
  }
  return parts.join(' | ');
};

// ─────────────────────────────────────────────────────────────
// CMCHIS Health Insurance Card Store & API Helpers
// ─────────────────────────────────────────────────────────────

const cmchisKey = (userId) => `telemed_cmchis_card_${userId || 'guest'}`;
const SHARED_CMCHIS_INDEX_KEY = 'telemed_shared_cmchis_index';

export const maskInsuranceNumber = (raw = '') => {
  const clean = String(raw || '').replace(/[\s-]+/g, '').trim();
  if (!clean) return '';
  if (clean.length <= 4) return `XXXX-${clean}`;
  const last4 = clean.slice(-4);
  const groupCount = Math.max(1, Math.ceil((clean.length - 4) / 4));
  return `${Array.from({ length: groupCount }, () => 'XXXX').join('-')}-${last4}`;
};

const readSharedCmchisIndex = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SHARED_CMCHIS_INDEX_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const syncSharedCmchisIndex = (card, patientName) => {
  const index = readSharedCmchisIndex();
  const key = (patientName || card?.patient_name || card?.cardholder_name || '').trim().toLowerCase();
  if (!key) return;
  if (card) {
    index[key] = card;
  } else {
    delete index[key];
  }
  try {
    localStorage.setItem(SHARED_CMCHIS_INDEX_KEY, JSON.stringify(index));
  } catch {
    // Ignore storage quota error
  }
};

export const fetchPatientCmchisCard = async (userId, token, patientName = '') => {
  if (!isDemoToken(token)) {
    try {
      const { data } = await api.get('/patients/cmchis-card');
      return data || null;
    } catch {
      // Fallback to localStorage if backend unreachable
    }
  }

  try {
    const raw = localStorage.getItem(cmchisKey(userId));
    if (raw) return JSON.parse(raw);
    if (patientName) {
      const shared = readSharedCmchisIndex();
      return shared[patientName.trim().toLowerCase()] || null;
    }
  } catch {
    // Ignore parse error
  }
  return null;
};

export const savePatientCmchisCard = async (userId, token, payload, existingCard = null) => {
  const {
    scheme_name = 'CMCHIS',
    cardholder_name,
    card_number,
    family_card_number,
    expiry_date,
    file,
    patientName,
  } = payload;

  if (file) {
    const validation = validateReportFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
  } else if (!existingCard) {
    throw new Error('Please choose or drop a CMCHIS card image or PDF file.');
  }

  if (!isDemoToken(token)) {
    try {
      const formData = new FormData();
      formData.append('scheme_name', scheme_name || 'CMCHIS');
      if (cardholder_name !== undefined) formData.append('cardholder_name', String(cardholder_name).trim());
      if (card_number && String(card_number).trim()) {
        formData.append('card_number', String(card_number).trim());
      }
      if (family_card_number !== undefined) {
        formData.append('family_card_number', String(family_card_number || '').trim());
      }
      if (expiry_date !== undefined) {
        formData.append('expiry_date', String(expiry_date || '').trim());
      }
      if (file) {
        formData.append('file', file);
      }

      const method = existingCard ? api.put : api.post;
      const { data } = await method('/patients/cmchis-card', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      emitPatientDataUpdated();
      return data;
    } catch (err) {
      if (err.response && err.response.status < 500) {
        const msg = err.response?.data?.detail || 'Could not save CMCHIS card details.';
        throw new Error(typeof msg === 'string' ? msg : 'Invalid CMCHIS card details.');
      }
      // Network/proxy unreachable -> fall back cleanly to demo localStorage
    }
  }

  let dataUrl = existingCard?.file_data_url || '';
  if (file) {
    dataUrl = await readFileAsDataUrl(file);
  }

  const nowIso = new Date().toISOString();
  const maskedCard = card_number && String(card_number).trim()
    ? maskInsuranceNumber(card_number)
    : existingCard?.card_number_masked || '';
  const maskedFamily = family_card_number !== undefined
    ? (String(family_card_number).trim() ? maskInsuranceNumber(family_card_number) : null)
    : (existingCard?.family_card_number_masked || null);

  const savedCard = {
    id: existingCard?.id || `CMCHIS-${Date.now().toString().slice(-6)}`,
    patient_id: userId || 'pat_demo',
    patient_name: patientName || cardholder_name?.trim() || 'Patient',
    scheme_name: scheme_name || 'CMCHIS',
    cardholder_name: (cardholder_name || existingCard?.cardholder_name || '').trim(),
    card_number_masked: maskedCard,
    family_card_number_masked: maskedFamily,
    expiry_date: expiry_date !== undefined ? (String(expiry_date).trim() || null) : (existingCard?.expiry_date || null),
    original_filename: file ? file.name : existingCard?.original_filename,
    file_size_bytes: file ? file.size : (existingCard?.file_size_bytes || 0),
    mime_type: file ? (file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg')) : existingCard?.mime_type,
    file_data_url: dataUrl,
    verification_status: 'pending',
    rejection_reason: null,
    verified_at: null,
    verification_history: [
      ...(existingCard?.verification_history || []),
      {
        status: 'pending',
        action: existingCard ? 'updated' : 'uploaded',
        timestamp: nowIso,
        actor_id: userId || 'pat_demo',
        actor_role: 'patient',
      },
    ],
    created_at: existingCard?.created_at || nowIso,
    updated_at: nowIso,
  };

  try {
    localStorage.setItem(cmchisKey(userId), JSON.stringify(savedCard));
    syncSharedCmchisIndex(savedCard, patientName);
  } catch {
    throw new Error('Selected file is too large for browser demo storage. Please use a file under 2 MB in offline mode.');
  }
  emitPatientDataUpdated();
  return savedCard;
};

export const deletePatientCmchisCard = async (userId, token, patientName = '', existingCard = null) => {
  if (!isDemoToken(token)) {
    try {
      await api.delete('/patients/cmchis-card');
      emitPatientDataUpdated();
      return true;
    } catch (err) {
      if (err.response && err.response.status < 500) {
        const msg = err.response?.data?.detail || 'Could not remove CMCHIS card.';
        throw new Error(typeof msg === 'string' ? msg : 'Delete failed.');
      }
    }
  }

  try {
    localStorage.removeItem(cmchisKey(userId));
    syncSharedCmchisIndex(null, patientName || existingCard?.patient_name);
  } catch {
    // Ignore
  }
  emitPatientDataUpdated();
  return true;
};

export const fetchCmchisPreviewUrl = async (card, token) => {
  if (!card) return null;
  if (card.file_data_url) {
    return { url: card.file_data_url, revoke: false };
  }
  if (!isDemoToken(token) && card.id) {
    try {
      const response = await api.get(`/patients/cmchis-card/${card.id}/file?inline=true`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(
        new Blob([response.data], { type: card.mime_type || 'image/jpeg' })
      );
      return { url: blobUrl, revoke: true };
    } catch {
      return null;
    }
  }
  return null;
};

export const fetchAssignedPatientCmchisCard = async ({ appointmentId, patientId, patientName, token }) => {
  if (!isDemoToken(token)) {
    try {
      if (appointmentId && !String(appointmentId).startsWith('apt-') && !String(appointmentId).startsWith('APT-')) {
        const { data } = await api.get(`/appointments/${appointmentId}/cmchis-card`);
        return data || null;
      }
      if (patientId && !String(patientId).startsWith('PAT-')) {
        const { data } = await api.get(`/doctors/patients/${patientId}/cmchis-card`);
        return data || null;
      }
    } catch (err) {
      if (err.response?.status === 403) {
        throw new Error(err.response?.data?.detail || 'Not authorized to view this patient CMCHIS card.');
      }
    }
  }

  if (patientName) {
    const shared = readSharedCmchisIndex();
    const match = shared[patientName.trim().toLowerCase()];
    if (match) return match;
    if (patientName.toLowerCase().includes('priya kannan')) {
      return fetchPatientCmchisCard('pat_2841', null, patientName);
    }
  }
  return null;
};

export const fetchAdminCmchisCards = async (token) => {
  if (!isDemoToken(token)) {
    try {
      const { data } = await api.get('/admin/cmchis-cards');
      if (Array.isArray(data)) return data;
    } catch {
      // Fallback
    }
  }
  const index = readSharedCmchisIndex();
  return Object.values(index);
};

export const verifyAdminCmchisCard = async (token, cardId, { action, rejection_reason = '' }, fallbackCard = null) => {
  if (!isDemoToken(token)) {
    try {
      const { data } = await api.patch(`/admin/cmchis-cards/${cardId}/verify`, {
        action,
        rejection_reason: rejection_reason || null,
      });
      emitPatientDataUpdated();
      return data;
    } catch (err) {
      if (err.response && err.response.status < 500) {
        const msg = err.response?.data?.detail || 'Failed to update verification status.';
        throw new Error(typeof msg === 'string' ? msg : 'Verification error.');
      }
    }
  }

  if (!fallbackCard) return null;
  if (action === 'reject' && !String(rejection_reason).trim()) {
    throw new Error('Please enter a rejection reason.');
  }
  const nowIso = new Date().toISOString();
  const nextStatus = action === 'verify' ? 'verified' : 'rejected';
  const updated = {
    ...fallbackCard,
    verification_status: nextStatus,
    rejection_reason: action === 'reject' ? String(rejection_reason).trim() : null,
    verified_at: nowIso,
    updated_at: nowIso,
    verification_history: [
      ...(fallbackCard.verification_history || []),
      {
        status: nextStatus,
        action,
        reason: action === 'reject' ? String(rejection_reason).trim() : null,
        timestamp: nowIso,
        actor_id: 'admin_demo',
        actor_role: 'admin',
      },
    ],
  };

  try {
    if (fallbackCard.patient_id) {
      const existingRaw = localStorage.getItem(cmchisKey(fallbackCard.patient_id));
      if (existingRaw) {
        localStorage.setItem(cmchisKey(fallbackCard.patient_id), JSON.stringify(updated));
      }
    }
    syncSharedCmchisIndex(updated, fallbackCard.patient_name);
  } catch {
    // Ignore
  }
  emitPatientDataUpdated();
  return updated;
};

/* ─────────────────────────────────────────────────────────────
   PATIENT PROFILE PHOTO & AADHAAR CARD PHOTOCOPY (PDF / ANY FORMAT)
───────────────────────────────────────────────────────────── */
const aadhaarKey = (userId) => `telemed_patient_aadhaar_${userId || 'guest'}`;

export const readImageAsCompressedDataUrl = async (file, maxDim = 900, quality = 0.85) => {
  const dataUrl = await readFileAsDataUrl(file);
  const mime = (file.type || '').toLowerCase();
  if (mime.includes('svg') || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const largest = Math.max(img.width, img.height);
        const scale = largest > maxDim ? maxDim / largest : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

export const validateAadhaarFile = (file) => {
  if (!file) {
    return { valid: false, error: 'Please select or drop an Aadhaar card photocopy (PDF or any image/document format).' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }
  if (file.size > MAX_REPORT_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File size exceeds the 10 MB maximum limit.' };
  }
  return { valid: true };
};

export const maskAadhaarNumber = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '').slice(0, 12);
  if (!digits) return 'XXXX XXXX XXXX';
  const last4 = digits.slice(-4).padStart(4, 'X');
  return `XXXX XXXX ${last4}`;
};

export const fetchPatientAadhaarCard = (userId) => {
  try {
    const raw = localStorage.getItem(aadhaarKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const savePatientAadhaarCard = async (
  userId,
  { holder_name, aadhaar_number, file, back_file, patientName },
  existingDoc = null
) => {
  if (!file && !existingDoc) {
    throw new Error('Please upload an Aadhaar card photocopy (PDF, image, or any format).');
  }

  let fileDataUrl = existingDoc?.file_data_url || '';
  let fileMime = existingDoc?.mime_type || '';
  let fileName = existingDoc?.original_filename || '';
  let fileSize = existingDoc?.file_size_bytes || 0;

  if (file) {
    const check = validateAadhaarFile(file);
    if (!check.valid) throw new Error(check.error);
    fileMime = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
    fileName = file.name;
    fileSize = file.size;
    if (fileMime.startsWith('image/')) {
      fileDataUrl = await readImageAsCompressedDataUrl(file, 1100, 0.88);
      fileMime = 'image/jpeg';
    } else {
      fileDataUrl = await readFileAsDataUrl(file);
    }
  }

  let backDataUrl = existingDoc?.back_file_data_url || '';
  let backFileName = existingDoc?.back_filename || '';
  if (back_file) {
    const backCheck = validateAadhaarFile(back_file);
    if (!backCheck.valid) throw new Error(backCheck.error);
    backFileName = back_file.name;
    if ((back_file.type || '').startsWith('image/')) {
      backDataUrl = await readImageAsCompressedDataUrl(back_file, 1100, 0.88);
    } else {
      backDataUrl = await readFileAsDataUrl(back_file);
    }
  }

  const digits = String(aadhaar_number || '').replace(/\D/g, '').slice(0, 12);
  const masked = digits
    ? maskAadhaarNumber(digits)
    : existingDoc?.aadhaar_masked || 'XXXX XXXX XXXX';

  const nowIso = new Date().toISOString();
  const saved = {
    id: existingDoc?.id || `AADHAAR-${Date.now().toString().slice(-6)}`,
    patient_id: userId || 'pat_demo',
    holder_name: String(holder_name || existingDoc?.holder_name || patientName || 'Patient').trim(),
    aadhaar_masked: masked,
    original_filename: fileName,
    mime_type: fileMime,
    file_size_bytes: fileSize,
    file_data_url: fileDataUrl,
    back_filename: backFileName || null,
    back_file_data_url: backDataUrl || null,
    updated_at: nowIso,
    created_at: existingDoc?.created_at || nowIso,
  };

  try {
    localStorage.setItem(aadhaarKey(userId), JSON.stringify(saved));
  } catch {
    throw new Error('Selected file is too large for browser storage. Please use a file under 2 MB.');
  }
  emitPatientDataUpdated();
  return saved;
};

export const deletePatientAadhaarCard = (userId) => {
  try {
    localStorage.removeItem(aadhaarKey(userId));
  } catch {
    // Ignore
  }
  emitPatientDataUpdated();
  return true;
};
