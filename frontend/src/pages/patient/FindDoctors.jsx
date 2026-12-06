import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { 
  Search, Stethoscope, Star, CheckCircle, ClipboardList,
  Calendar, LogOut, Activity, ArrowRight, SlidersHorizontal, RotateCcw
} from 'lucide-react';
import AIIntakeModal from '../../components/AIIntakeModal';

const DEMO_DOCTORS = [
  {
    id: 'doc-01',
    initial: 'R',
    name: 'Dr. Rajesh Sharma',
    speciality: 'General Medicine',
    qualifications: 'MBBS, MD (Internal Medicine - AIIMS New Delhi) • 14 yrs exp',
    council: 'Council: Delhi Medical Council (DMC-24819)',
    bio: 'Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.',
    fee: 400,
    rating: 5.0,
    languages: ['English', 'Hindi', 'Punjabi'],
  },
  {
    id: 'doc-02',
    initial: 'A',
    name: 'Dr. Ananya Iyer',
    speciality: 'Dermatology',
    qualifications: 'MBBS, DVD, MD (Dermatology) • 10 yrs exp',
    council: 'Council: Tamil Nadu Medical Council (TMC-78902)',
    bio: 'Cosmetologist and Dermatologist with extensive experience in pediatric dermatology, acne, and allergy care.',
    fee: 699,
    rating: 4.9,
    languages: ['English', 'Tamil', 'Hindi'],
  },
];

const DEMO_SLOTS = [
  { start: '09:00', end: '09:30' },
  { start: '09:30', end: '10:00' },
  { start: '10:00', end: '10:30' },
  { start: '10:30', end: '11:00' },
  { start: '11:00', end: '11:30' },
  { start: '12:00', end: '12:30' },
  { start: '13:00', end: '13:30' },
  { start: '14:00', end: '14:30' },
  { start: '15:00', end: '15:30' },
  { start: '16:00', end: '16:30' },
];

const getLocalDate = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};

const FindDoctors = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [maxFee, setMaxFee] = useState(2000);
  const [minimumRating, setMinimumRating] = useState('0');
  const [sortBy, setSortBy] = useState('recommended');
  const [doctorsList, setDoctorsList] = useState(DEMO_DOCTORS);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingDate, setBookingDate] = useState(getLocalDate);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [timeSlots, setTimeSlots] = useState(DEMO_SLOTS);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [slotLoading, setSlotLoading] = useState(false);
  const [directoryNotice, setDirectoryNotice] = useState('');
  const [slotsFromDemo, setSlotsFromDemo] = useState(true);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeResult, setIntakeResult] = useState(null);

  useEffect(() => {
    const savedQuery = sessionStorage.getItem('telemed_search_term');
    if (savedQuery) {
      setSearchQuery(savedQuery);
      sessionStorage.removeItem('telemed_search_term');
    }

    let active = true;
    api.get('/doctors/search')
      .then(({ data }) => {
        if (!active) return;
        const doctors = data.map((doctor) => ({
          id: doctor.id,
          initial: doctor.user?.full_name?.trim()?.[0] || 'D',
          name: doctor.user?.full_name || 'Verified doctor',
          speciality: doctor.speciality?.name || 'General Medicine',
          specialityId: doctor.speciality?.id,
          qualifications: `${doctor.qualifications || 'Qualified clinician'} • ${doctor.years_of_experience || 0} yrs exp`,
          council: `${doctor.license_council || 'Medical council'} • ${doctor.medical_license_number || ''}`,
          bio: doctor.bio || 'Available for online consultation.',
          fee: Number(doctor.consultation_fee) || 0,
          rating: Number(doctor.rating) || 0,
          languages: (doctor.languages_spoken || '').split(',').map((language) => language.trim()).filter(Boolean),
        }));
        setDoctorsList(doctors);
        setSelectedDoctor(null);
        setDirectoryNotice('');
      })
      .catch(() => {
        if (!active) return;
        setDirectoryNotice('Showing sample doctor profiles because the directory service is unavailable.');
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = doctorsList.filter((doctor) => {
      const matchesQuery = !query || [
        doctor.name, doctor.speciality, doctor.qualifications, doctor.bio,
        ...(doctor.languages || []),
      ].join(' ').toLowerCase().includes(query);
      const matchesSpeciality = !selectedSpeciality || doctor.speciality.toLowerCase() === selectedSpeciality.toLowerCase();
      const matchesLanguage = !selectedLanguage || doctor.languages?.some((language) => language.toLowerCase() === selectedLanguage.toLowerCase());
      const matchesFee = doctor.fee <= maxFee;
      const matchesRating = doctor.rating >= Number(minimumRating);
      return matchesQuery && matchesSpeciality && matchesLanguage && matchesFee && matchesRating;
    });

    if (sortBy === 'fee-low') matches.sort((a, b) => a.fee - b.fee);
    if (sortBy === 'fee-high') matches.sort((a, b) => b.fee - a.fee);
    if (sortBy === 'rating') matches.sort((a, b) => b.rating - a.rating);
    return matches;
  }, [doctorsList, maxFee, minimumRating, searchQuery, selectedLanguage, selectedSpeciality, sortBy]);

  useEffect(() => {
    setSelectedDoctor((current) => (
      filteredDoctors.some((doctor) => doctor.id === current?.id)
        ? current
        : filteredDoctors[0] || null
    ));
  }, [filteredDoctors]);

  useEffect(() => {
    if (!selectedDoctor || !bookingDate) return undefined;
    let active = true;
    setSlotLoading(true);
    setSelectedSlot(null);
    api.get(`/doctors/${selectedDoctor.id}/slots`, { params: { date: bookingDate } })
      .then(({ data }) => {
        if (!active) return;
        const slots = (data.slots || [])
          .filter((slot) => slot.is_available)
          .map((slot) => ({ start: slot.start_time, end: slot.end_time }));
        setTimeSlots(slots);
        setSlotsFromDemo(false);
      })
      .catch(() => {
        if (!active) return;
        setTimeSlots(DEMO_SLOTS);
        setSlotsFromDemo(true);
      })
      .finally(() => {
        if (active) setSlotLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctor?.id, bookingDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSpeciality('');
    setSelectedLanguage('');
    setMaxFee(2000);
    setMinimumRating('0');
    setSortBy('recommended');
  };

  const handleProceedToPay = () => {
    if (!selectedDoctor || !selectedSlot) return;
    sessionStorage.setItem('booking_details', JSON.stringify({
      doctor: selectedDoctor,
      date: bookingDate,
      slot: selectedSlot,
      fee: selectedDoctor.fee,
      aiIntakeSummary: intakeResult?.clinical_summary_for_doctor || ''
    }));
    navigate('/patient/checkout');
  };

  const handleIntakeComplete = (result) => {
    setIntakeResult(result);
    const specialityByCode = {
      GENMED: 'General Medicine',
      DERMA: 'Dermatology',
      CARDIO: 'Cardiology',
      PEDIA: 'Pediatrics',
      ORTHO: 'Orthopedics',
    };
    const recommendedSpeciality = specialityByCode[result.recommended_speciality_code];
    if (recommendedSpeciality) setSelectedSpeciality(recommendedSpeciality);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans antialiased">
      {/* Top Navbar matching Screenshot 3 */}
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

        <div className="flex items-center space-x-6 text-sm">
          <Link to="/patient/find-doctors" className="text-[#0084a8] font-bold border-b-2 border-[#0084a8] pb-0.5">
            Find Doctors
          </Link>
          <Link to="/patient/appointments" className="text-slate-600 hover:text-slate-900 font-medium">
            My Appointments
          </Link>
          <Link to="/patient/prescriptions" className="text-slate-600 hover:text-slate-900 font-medium">
            Prescriptions
          </Link>

          <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
              {user?.fullName?.[0]?.toUpperCase() || 'P'}
            </div>
            <span className="font-semibold text-xs text-slate-800">{user?.fullName || 'Patient'}</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 ml-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Search Box */}
      <div className="max-w-6xl mx-auto px-4 pt-6 pb-2">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctors by name or keyword..."
              className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
            />
          </div>

          <div>
            <select
              value={selectedSpeciality}
              onChange={(e) => setSelectedSpeciality(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none"
            >
              <option value="">All Specialities</option>
              <option value="General Medicine">General Medicine</option>
              <option value="Dermatology">Dermatology</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Pediatrics">Pediatrics</option>
            </select>
          </div>

          <div>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none"
            >
              <option value="">Any Language</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Tamil">Tamil</option>
              <option value="Punjabi">Punjabi</option>
            </select>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:grid-cols-[1fr_1fr_1fr_auto]">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Maximum consultation fee · ₹{maxFee}
            <input
              type="range"
              min="200"
              max="2000"
              step="100"
              value={maxFee}
              onChange={(event) => setMaxFee(Number(event.target.value))}
              className="mt-2 block w-full accent-[#0084a8]"
              aria-label="Maximum consultation fee"
            />
          </label>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Minimum rating
            <select
              value={minimumRating}
              onChange={(event) => setMinimumRating(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="0">Any rating</option>
              <option value="4">4.0 and above</option>
              <option value="4.5">4.5 and above</option>
              <option value="4.8">4.8 and above</option>
            </select>
          </label>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Sort doctors
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Highest rated</option>
              <option value="fee-low">Fee: low to high</option>
              <option value="fee-high">Fee: high to low</option>
            </select>
          </label>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center justify-center gap-1.5 self-end rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear filters
          </button>
        </div>
      </div>

      <section className="max-w-6xl mx-auto px-4 pt-3" aria-label="Smart pre-visit intake">
        <div className="flex flex-col gap-4 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Prepare a pre-visit symptom brief</h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">
                A rule-based screen can organize your answers and suggest a specialty. It is not an AI diagnosis or a substitute for medical care.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIntakeOpen(true)}
            className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800"
          >
            {intakeResult ? 'Review symptom brief' : 'Start guided intake'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {intakeResult && (
          <div role="status" className="mt-3 flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold text-emerald-900">Pre-visit brief ready for your demo booking</p>
              <p className="mt-1 text-xs leading-5 text-emerald-800">{intakeResult.patient_friendly_summary}</p>
              <p className="mt-1 text-[11px] text-emerald-800">Suggested specialty: {intakeResult.recommended_speciality_code}</p>
            </div>
            <button type="button" onClick={() => setIntakeResult(null)} className="self-start text-xs font-semibold text-emerald-800 underline sm:self-center">
              Remove brief
            </button>
          </div>
        )}
      </section>

      {/* Main Content: Step 1 (All Doctors Directory) -> Step 2 (Dedicated Select Consultation View) */}
      <main className="max-w-6xl mx-auto px-4 py-4">
        {!selectedDoctor ? (
        /* Step 1: Available Verified Specialists */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-900">
            <div className="flex items-center space-x-2 text-sm font-bold">
              <Stethoscope className="w-4 h-4 text-[#0084a8]" />
              <span>Available verified specialists ({filteredDoctors.length})</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"><SlidersHorizontal className="h-3.5 w-3.5" /> Refine your search</span>
          </div>

          {directoryNotice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{directoryNotice}</div>
          )}

          <div className="space-y-4">
            {directoryLoading && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading verified doctor profiles...</div>
            )}
            {!directoryLoading && filteredDoctors.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <Search className="mx-auto h-8 w-8 text-slate-300" />
                <h3 className="mt-3 text-sm font-bold text-slate-800">No doctors match these filters</h3>
                <p className="mt-1 text-xs text-slate-500">Try another speciality, language or fee range.</p>
                <button type="button" onClick={clearFilters} className="mt-4 text-xs font-bold text-teal-700 hover:underline">Clear all filters</button>
              </div>
            )}
            {filteredDoctors.map((doc) => {
              const isSelected = selectedDoctor?.id === doc.id;
              return (
                <button
                  type="button"
                  key={doc.id}
                  onClick={() => setSelectedDoctor(doc)}
                  className={`w-full rounded-2xl p-5 border text-left transition-all cursor-pointer shadow-xs hover:shadow-md ${
                    isSelected ? 'border-2 border-[#0084a8] ring-2 ring-[#0084a8]/10' : 'border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-800 font-bold text-lg flex items-center justify-center flex-shrink-0">
                        {doc.initial}
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h3 className="font-bold text-sm text-slate-900">{doc.name}</h3>
                          <CheckCircle className="w-4 h-4 text-emerald-500 fill-emerald-100" aria-label="Verified doctor" />
                        </div>
                        <span className="text-xs font-semibold text-[#0084a8] block mt-0.5">{doc.speciality}</span>
                        <p className="text-[11px] text-slate-500 mt-0.5">{doc.qualifications}</p>
                        <p className="text-[10px] text-slate-400">{doc.council}</p>
                        {doc.languages?.length > 0 && (
                          <p className="mt-1 text-[10px] text-slate-500">Languages: {doc.languages.join(', ')}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-base font-black text-slate-900 block">₹ {doc.fee}</span>
                      <div className="flex items-center text-xs text-amber-500 font-bold justify-end space-x-0.5 mt-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{doc.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 italic">
                    "{doc.bio}"
                  </p>
                </button>
              );
            })}
          </div>
        </div>
        ) : (
        /* Step 2: Dedicated Select Consultation Time View */
        <div className="space-y-5 max-w-4xl mx-auto pb-12">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedDoctor(null)}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold"
            >
              ← Back to All Doctors
            </button>
            <div className="text-xs font-bold text-slate-700">
              Booking with <span className="text-[#0084a8]">{selectedDoctor.name}</span> ({selectedDoctor.speciality})
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-start space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-800 font-bold text-lg flex items-center justify-center flex-shrink-0">
                  {selectedDoctor.initial}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{selectedDoctor.name}</h3>
                  <span className="text-xs font-semibold text-[#0084a8] block">{selectedDoctor.speciality}</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{selectedDoctor.qualifications}</p>
                  <p className="text-[10px] text-slate-400">{selectedDoctor.council}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 p-2.5 rounded-xl bg-slate-50 border border-slate-100 italic">
                "{selectedDoctor.bio}"
              </p>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <span className="text-slate-500">Consultation Fee</span>
                <span className="font-black text-slate-900">₹{selectedDoctor.fee}</span>
              </div>
            </div>

            <div className="md:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-[#0084a8]" />
              <span>Select Consultation Time</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {selectedDoctor
                ? <>Booking with <strong className="text-slate-700">{selectedDoctor.name}</strong></>
                : 'Choose a doctor to see appointment times.'}
            </p>
          </div>

          {/* Date Picker Input */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              DATE
            </label>
            <input 
              type="date"
              value={bookingDate}
              min={getLocalDate()}
              onChange={(e) => setBookingDate(e.target.value)}
              disabled={!selectedDoctor}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0084a8]/30 focus:border-[#0084a8]"
            />
          </div>

          {/* Available Slots Grid */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              AVAILABLE SLOTS (30 MIN)
            </label>
            {slotsFromDemo && selectedDoctor && (
              <p className="mb-2 text-[10px] text-amber-700">Sample schedule shown while availability service is offline.</p>
            )}
            {slotLoading ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">Checking available times...</p>
            ) : timeSlots.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">No appointment times are available for this date.</p>
            ) : (
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {timeSlots.map((slot, i) => {
                const isSlotSelected = selectedSlot?.start === slot.start && selectedSlot?.end === slot.end;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold border text-center transition-all ${
                      isSlotSelected
                        ? 'bg-[#0084a8] text-white border-[#0084a8] shadow-sm font-bold scale-[1.02]'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {slot.start} - {slot.end}
                  </button>
                );
              })}
            </div>
            )}
          </div>

          {/* Fee and demo-booking summary */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Consultation Fee:</span>
              <span className="font-bold text-slate-900">₹{selectedDoctor?.fee ?? '—'}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Booking mode:</span>
              <span className="font-bold text-amber-700">Demo · no slot hold</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleProceedToPay}
            disabled={!selectedDoctor || !selectedSlot || slotLoading}
            className="w-full py-3 bg-[#0084a8] hover:bg-[#007393] disabled:cursor-not-allowed disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center space-x-1.5"
          >
            <span>Review demo booking</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
            </div>
          </div>
        </div>
        )}
      </main>
      <AIIntakeModal
        isOpen={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        onComplete={handleIntakeComplete}
      />
    </div>
  );
};

export default FindDoctors;
