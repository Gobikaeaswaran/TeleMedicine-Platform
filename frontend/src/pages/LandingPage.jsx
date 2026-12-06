import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, CheckCircle2, ChevronRight,
  ClipboardList, Clock3, FileHeart, HeartPulse, Menu, Search, ShieldCheck,
  Stethoscope, X
} from 'lucide-react';

const specialties = [
  { name: 'General Medicine', detail: 'Everyday health concerns', icon: Stethoscope },
  { name: 'Dermatology', detail: 'Skin, hair and nail care', icon: Activity },
  { name: 'Cardiology', detail: 'Heart and circulation', icon: HeartPulse },
  { name: 'Pediatrics', detail: 'Care for children', icon: ShieldCheck },
];

const careFeatures = [
  { title: 'Guided symptom intake', detail: 'Create a structured pre-visit brief and review a limited warning-keyword screen.', icon: ClipboardList },
  { title: 'Smart doctor discovery', detail: 'Filter available doctors by speciality, language, fees and rating.', icon: Stethoscope },
  { title: 'Connected care records', detail: 'Keep appointment history and your patient profile together.', icon: FileHeart },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const findCare = (term = query) => {
    sessionStorage.setItem('telemed_search_term', term);
    navigate('/login', { state: { from: '/patient/find-doctors' } });
  };

  return (
    <div className="min-h-screen bg-[#f4f7f9] text-slate-900 font-sans antialiased">
      {/* Top Clinical Utility Strip */}
      <div className="bg-[#093d4d] text-teal-100 text-[11px] border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              Trusted care, built around you
            </span>
          </div>
          <div className="hidden items-center gap-4 text-teal-200 sm:flex">
            <span>Verified clinicians</span>
            <span>•</span>
            <span>Pre-visit symptom brief</span>
            <span>•</span>
            <span>Convenient appointments</span>
          </div>
        </div>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur shadow-xs">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="TeleMedCare home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00738a] text-white shadow-sm">
              <Activity className="h-5 w-5 stroke-[2.5]" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-slate-900">
                TeleMed<span className="text-[#00738a]">Care</span>
              </span>
              <span className="hidden sm:inline-block rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00738a]">
                Verified clinicians
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#find-care" className="transition hover:text-[#00738a]">Find care</a>
            <a href="#how-it-works" className="transition hover:text-[#00738a]">How it works</a>
            <a href="#services" className="transition hover:text-[#00738a]">Our services</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#d97706] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#b45309]"
            >
              Create account
            </Link>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <nav className="space-y-1 border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            <a href="#find-care" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700">Find care</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700">How it works</a>
            <a href="#services" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700">Our services</a>
            <div className="flex gap-2 pt-2">
              <Link to="/login" className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-semibold">Log in</Link>
              <Link to="/register" className="flex-1 rounded-xl bg-[#d97706] px-4 py-2 text-center text-sm font-bold text-white">Create account</Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Deep Teal Clinical Hero Matching Screenshot 1 */}
        <section
          id="find-care"
          className="relative overflow-hidden bg-gradient-to-br from-[#064e5f] via-[#006b80] to-[#0a3140] text-white"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-teal-300/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:py-20">
            {/* Left Hero Content */}
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-teal-50 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-teal-200" />
                Trusted care, built around you
              </div>

              <h1 className="max-w-2xl text-3xl font-black leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                Good health starts with a <span className="text-[#f5b731]">conversation.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-teal-50/90 sm:text-base sm:leading-7">
                Find verified doctors, book an online consultation, and keep your care journey in one place.
              </p>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  findCare();
                }}
                className="mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-slate-950/20 sm:flex-row"
              >
                <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <Search className="h-5 w-5 flex-shrink-0 text-[#00738a]" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Doctor, speciality or health concern"
                    className="w-full border-0 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                    aria-label="Search doctors or specialities"
                  />
                </label>
                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#d97706] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b45309]"
                >
                  Find a doctor <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {specialties.map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => findCare(name)}
                    className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-teal-50 transition hover:bg-white/20"
                  >
                    {name}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-teal-100">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Verified clinicians</span>
                <span className="flex items-center gap-1.5"><ClipboardList className="h-4 w-4 text-teal-200" /> Pre-visit symptom brief</span>
                <span className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-teal-200" /> Convenient appointments</span>
              </div>
            </div>

            {/* Right Floating White Preview Card Matching Screenshot 1 */}
            <div className="relative mx-auto w-full max-w-[490px]">
              <div className="rounded-[26px] border border-white/20 bg-white p-5 text-slate-900 shadow-2xl shadow-slate-950/30 sm:p-6">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#00738a]">Your care, connected</p>
                    <h2 className="mt-1 text-xl font-extrabold leading-tight text-slate-900">
                      A doctor is closer than you think.
                    </h2>
                  </div>
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#00738a] border border-teal-100">
                    <ClipboardList className="h-5 w-5" />
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[#00738a] text-sm font-black text-white shadow-xs">
                    DR
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">Care from verified doctors</p>
                    <p className="mt-0.5 text-xs text-slate-500">Explore clinicians and prepare for your visit</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {['Find care', 'Prepare visit', 'Follow up'].map((step, index) => (
                    <div key={step} className="rounded-xl border border-teal-100 bg-teal-50/70 px-2 py-2.5 text-center">
                      <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#00738a] text-[11px] font-black text-white">
                        {index + 1}
                      </span>
                      <span className="mt-1.5 block text-[11px] font-bold text-slate-800">{step}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#00738a] p-4 text-white">
                  <div>
                    <p className="text-sm font-bold">Healthcare that follows through</p>
                    <p className="mt-0.5 text-[11px] text-teal-100">Appointments, care notes and prescriptions together.</p>
                  </div>
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                    <FileHeart className="h-5 w-5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Specialties Grid */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#00738a]">Explore care</p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                What can we help with today?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => findCare('')}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#00738a] hover:text-[#064e5f]"
            >
              Browse all doctors <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {specialties.map(({ name, detail, icon: Icon }) => (
              <button
                type="button"
                key={name}
                onClick={() => findCare(name)}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#00738a]/50 hover:shadow-md"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#00738a] transition group-hover:bg-[#00738a] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-4 block font-bold text-slate-900">{name}</span>
                <span className="mt-1 block text-sm text-slate-500">{detail}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#00738a]">
                  Explore doctors <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Connected Experience Section */}
        <section id="services" className="border-y border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#00738a]">One connected experience</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">More than a video call.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Support before, during and after your appointment—with practical tools for patients and clinicians.
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {careFeatures.map(({ title, detail, icon: Icon }) => (
                <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-[#f8fafc] p-5 shadow-2xs">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[#00738a] text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900">{title}</h3>
                    <p className="mt-1 text-sm leading-5 text-slate-500">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 rounded-[28px] bg-gradient-to-r from-[#064e5f] to-[#00738a] p-7 text-white shadow-xl sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-200">Simple from the start</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Start your next step toward better care.</h2>
              <p className="mt-3 text-sm leading-6 text-teal-50">
                Create an account to find a doctor, book a consultation and manage your care in one place.
              </p>
            </div>
            <button
              type="button"
              onClick={() => findCare('')}
              className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d97706] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#b45309]"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} TeleMedCare. A better-connected care journey.</span>
          <span>For emergencies, contact your local emergency services.</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
