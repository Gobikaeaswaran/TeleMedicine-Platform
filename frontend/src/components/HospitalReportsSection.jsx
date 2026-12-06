import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  REPORT_CATEGORIES,
  addHospitalRecord,
  deleteHospitalRecord,
  downloadHospitalRecord,
  fetchReportPreviewUrl,
  sortReportsNewestFirst,
  updateHospitalRecord,
  validateReportFile,
} from '../utils/patientRecordsStore';
import { useLanguage } from '../hooks/useLanguage';

const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatBadge = (rec) => {
  const mime = (rec?.mime_type || '').toLowerCase();
  const name = (rec?.original_filename || rec?.file_name || rec?.file_path || '').toLowerCase();
  if (mime.includes('png') || name.endsWith('.png')) return 'PNG';
  if (mime.includes('jpeg') || mime.includes('jpg') || name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'JPG';
  return 'PDF';
};

const CATEGORY_KEY_MAP = {
  'Blood Test': 'catBloodTest',
  'X-Ray': 'catXRay',
  MRI: 'catMRI',
  'CT Scan': 'catCTScan',
  Prescription: 'catPrescription',
  'Lab Report': 'catLabReport',
  Other: 'catOther',
};

const HospitalReportsSection = ({
  records = [],
  userId,
  token,
  patientName = 'Patient',
  onRecordsChanged,
  title,
  subtitle,
  defaultFormOpen = false,
  readOnly = false,
}) => {
  const langCtx = useLanguage();
  const t = langCtx?.t || ((k) => k);
  const translateCat = (cat) => (CATEGORY_KEY_MAP[cat] ? t(CATEGORY_KEY_MAP[cat]) : cat);

  const [showUploadForm, setShowUploadForm] = useState(defaultFormOpen);
  const [editingId, setEditingId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewRecord, setPreviewRecord] = useState(null);
  const [previewSrc, setPreviewSrc] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const emptyForm = () => ({
    title: '',
    record_type: REPORT_CATEGORIES[0],
    hospital_name: '',
    doctor_name: '',
    report_date: new Date().toISOString().slice(0, 10),
    notes: '',
    file: null,
  });

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke = null;

    if (!previewRecord) {
      setPreviewSrc(null);
      setPreviewLoading(false);
      return undefined;
    }

    setPreviewLoading(true);
    fetchReportPreviewUrl(previewRecord, token)
      .then((res) => {
        if (!active) {
          if (res?.revoke && res.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res?.revoke) objectUrlToRevoke = res.url;
        setPreviewSrc(res?.url || null);
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [previewRecord, token]);

  const sortedRecords = useMemo(() => sortReportsNewestFirst(records), [records]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sortedRecords.filter((rec) => {
      const matchesCat = categoryFilter === 'All' || rec.record_type === categoryFilter;
      const matchesQuery =
        !q ||
        [rec.title, rec.record_type, rec.hospital_name, rec.doctor_name, rec.notes]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesQuery;
    });
  }, [sortedRecords, searchTerm, categoryFilter]);

  const localizeValidationError = (msg) => {
    if (!msg) return t('reportSaveError');
    if (msg.includes('choose or drop')) return t('invalidFileMissingError');
    if (msg.includes('Unsupported file format')) return t('invalidFileFormatError');
    if (msg.includes('MIME')) return t('invalidFileMimeError');
    if (msg.includes('empty')) return t('invalidFileEmptyError');
    if (msg.includes('10 MB')) return t('invalidFileSizeError');
    return msg;
  };

  const handleChosenFile = (chosen) => {
    if (!chosen) return;
    setErrorMsg('');
    const check = validateReportFile(chosen);
    if (!check.valid) {
      setErrorMsg(localizeValidationError(check.error));
      return;
    }
    setForm((f) => ({
      ...f,
      file: chosen,
      title: f.title || chosen.name.replace(/\.[^/.]+$/, ''),
    }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) handleChosenFile(dropped);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (!editingId) {
      const check = validateReportFile(form.file);
      if (!check.valid) {
        setErrorMsg(localizeValidationError(check.error));
        return;
      }
    }
    if (!form.title.trim()) {
      setErrorMsg(t('reportTitleRequiredError'));
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateHospitalRecord(userId, token, editingId, {
          ...form,
          patientName,
        });
        setStatusMsg(t('reportUpdateSuccess'));
      } else {
        await addHospitalRecord(userId, token, {
          ...form,
          patientName,
          title: form.title.trim() || form.file?.name || 'Medical Report',
        });
        setStatusMsg(t('reportUploadSuccess'));
      }
      setForm(emptyForm());
      setEditingId(null);
      setShowUploadForm(false);
      if (onRecordsChanged) await onRecordsChanged();
    } catch (err) {
      setErrorMsg(localizeValidationError(err?.message));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (rec) => {
    setErrorMsg('');
    setStatusMsg('');
    setEditingId(rec.id);
    setForm({
      title: rec.title || '',
      record_type: rec.record_type || REPORT_CATEGORIES[0],
      hospital_name: rec.hospital_name || '',
      doctor_name: rec.doctor_name || '',
      report_date: rec.report_date || new Date().toISOString().slice(0, 10),
      notes: rec.notes || '',
      file: null,
    });
    setShowUploadForm(true);
  };

  const handleDelete = async (rec) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await deleteHospitalRecord(userId, token, rec.id, patientName);
      if (previewRecord?.id === rec.id) setPreviewRecord(null);
      if (editingId === rec.id) {
        setEditingId(null);
        setShowUploadForm(false);
        setForm(emptyForm());
      }
      setStatusMsg(t('reportDeleteSuccess', { title: rec.title }));
      if (onRecordsChanged) await onRecordsChanged();
    } catch (err) {
      setErrorMsg(err?.message || t('reportDeleteError'));
    }
  };

  const renderIcon = (mimeType = '') => {
    if (mimeType.startsWith('image/')) return <ImageIcon className="w-5 h-5" />;
    return <FileText className="w-5 h-5" />;
  };

  const headingTitle = title || t('medicalReports');
  const headingSubtitle = subtitle || t('medicalReportsSubtitle');

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
            <FileCheck2 className="w-5 h-5 text-teal-700" />
            <span>{headingTitle}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{headingSubtitle}</p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              if (showUploadForm) {
                setShowUploadForm(false);
                setEditingId(null);
                setForm(emptyForm());
              } else {
                setEditingId(null);
                setForm(emptyForm());
                setShowUploadForm(true);
              }
              setStatusMsg('');
              setErrorMsg('');
            }}
            className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
          >
            {showUploadForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showUploadForm ? t('closeFormBtn') : t('uploadMedicalReportBtn')}</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div role="status" className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Upload / Edit Medical Report Form */}
      {!readOnly && showUploadForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-teal-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
                {editingId ? t('editFormHeader') : t('uploadFormHeader')}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {editingId ? t('editFormSubheader') : t('uploadFormSubheader')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {t('reportTitleLabel')}
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder={t('reportTitlePlaceholder')}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {t('reportTypeLabel')}
              </label>
              <select
                value={form.record_type}
                onChange={(e) => setForm((f) => ({ ...f, record_type: e.target.value }))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {REPORT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCat(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {t('hospitalLabLabel')}
              </label>
              <input
                type="text"
                value={form.hospital_name}
                onChange={(e) => setForm((f) => ({ ...f, hospital_name: e.target.value }))}
                placeholder={t('hospitalLabPlaceholder')}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  {t('reportDateField')}
                </label>
                <input
                  type="date"
                  required
                  value={form.report_date}
                  onChange={(e) => setForm((f) => ({ ...f, report_date: e.target.value }))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  {t('consultingDoctorLabel')}
                </label>
                <input
                  type="text"
                  value={form.doctor_name}
                  onChange={(e) => setForm((f) => ({ ...f, doctor_name: e.target.value }))}
                  placeholder={t('optionalPlaceholder')}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
              {t('descriptionOptionalLabel')}
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder={t('descriptionPlaceholder')}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {!editingId && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {t('reportFileLabel')}
              </label>
              <label
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`flex items-center justify-between gap-3 p-4 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
                  isDragging
                    ? 'border-teal-600 bg-teal-100/70 scale-[1.01]'
                    : 'border-teal-200 bg-teal-50/40 hover:bg-teal-50'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center flex-shrink-0">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {form.file
                        ? form.file.name
                        : isDragging
                          ? t('dropzoneActive')
                          : t('dropzoneIdle')}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {form.file
                        ? `${formatFileSize(form.file.size)} • ${form.file.type || 'PDF/Image'}`
                        : t('dropzoneAcceptedFormats')}
                    </p>
                  </div>
                </div>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => handleChosenFile(e.target.files?.[0] || null)}
                />
                {form.file && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setForm((f) => ({ ...f, file: null }));
                    }}
                    className="text-[10px] font-bold text-red-600 hover:underline flex-shrink-0"
                  >
                    {t('clear')}
                  </button>
                )}
              </label>
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowUploadForm(false);
                setEditingId(null);
                setForm(emptyForm());
              }}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#008170] hover:bg-[#006e5e] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              {saving ? t('savingBtn') : editingId ? t('updateReportSubmit') : t('uploadReportSubmit')}
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('searchReportsPlaceholder')}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="All">{t('allTypesOption', { count: records.length })}</option>
            {REPORT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {translateCat(cat)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Records List (Newest First) */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2.5 shadow-xs">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-800">{t('noReportsTitle')}</p>
          <p className="text-xs text-slate-500">
            {readOnly ? t('noReportsDoctorHint') : t('noReportsPatientHint')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRecords.map((rec) => {
            const uploadedDate = rec.created_at ? String(rec.created_at).slice(0, 10) : '';
            return (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3 hover:border-teal-200 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex flex-col items-center justify-center flex-shrink-0 border border-teal-100">
                      {renderIcon(rec.mime_type)}
                      <span className="text-[8px] font-black tracking-wider">{formatBadge(rec)}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{rec.title}</h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                          {translateCat(rec.record_type)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                        {rec.hospital_name && (
                          <span className="inline-flex items-center space-x-1">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            <span>{rec.hospital_name}</span>
                          </span>
                        )}
                        {rec.doctor_name && (
                          <span className="inline-flex items-center space-x-1">
                            <Stethoscope className="w-3 h-3 text-slate-400" />
                            <span>{rec.doctor_name}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{t('reportDateDisplay')} {rec.report_date || uploadedDate || '—'}</span>
                        </span>
                        {uploadedDate && (
                          <span className="inline-flex items-center space-x-1 text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>{t('uploadedDateDisplay')} {uploadedDate}</span>
                          </span>
                        )}
                        {rec.file_size_bytes > 0 && (
                          <span className="text-slate-400">{formatFileSize(rec.file_size_bytes)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => setPreviewRecord(rec)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t('previewBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadHospitalRecord(rec, token, patientName)}
                      className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold flex items-center space-x-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t('downloadBtn')}</span>
                    </button>
                    {!readOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(rec)}
                          aria-label={`${t('edit')} ${rec.title}`}
                          title={t('edit')}
                          className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-xl transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rec)}
                          aria-label={`Delete ${rec.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {rec.notes && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                    {rec.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewRecord && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewRecord(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-5 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{previewRecord.title}</h3>
                <p className="text-[11px] text-teal-200">
                  {translateCat(previewRecord.record_type)} • {previewRecord.hospital_name || '—'} •{' '}
                  {previewRecord.report_date || (previewRecord.created_at || '').slice(0, 10)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                aria-label={t('close')}
                className="p-1.5 rounded-xl hover:bg-white/15 text-teal-100 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {previewLoading ? (
                <div className="py-12 text-center text-xs text-slate-500">{t('loadingPreviewMsg')}</div>
              ) : previewSrc && previewRecord.mime_type?.startsWith('image/') ? (
                <img
                  src={previewSrc}
                  alt={previewRecord.title}
                  className="max-h-96 mx-auto rounded-2xl border border-slate-200 object-contain"
                />
              ) : previewSrc && previewRecord.mime_type?.includes('pdf') ? (
                <iframe
                  title={previewRecord.title}
                  src={previewSrc}
                  className="w-full h-96 rounded-2xl border border-slate-200"
                />
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                  <p>
                    <strong>{t('hospitalLabLabel')}:</strong> {previewRecord.hospital_name || '—'}
                  </p>
                  {previewRecord.doctor_name && (
                    <p>
                      <strong>{t('consultingDoctorLabel')}:</strong> {previewRecord.doctor_name}
                    </p>
                  )}
                  <p>
                    <strong>{t('reportDateDisplay')}</strong>{' '}
                    {previewRecord.report_date || (previewRecord.created_at || '').slice(0, 10)}
                  </p>
                  <p>
                    <strong>{t('uploadedDateDisplay')}</strong>{' '}
                    {previewRecord.created_at ? String(previewRecord.created_at).slice(0, 10) : '—'}
                  </p>
                  <p>
                    <strong>{t('descriptionOptionalLabel')}:</strong>{' '}
                    {previewRecord.notes || t('noneReported')}
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 flex justify-end space-x-2 bg-slate-50">
              <button
                type="button"
                onClick={() => downloadHospitalRecord(previewRecord, token, patientName)}
                className="px-4 py-2 bg-[#008170] hover:bg-[#006e5e] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('downloadFileBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalReportsSection;
