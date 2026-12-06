import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, CalendarCheck, CheckCircle2, ChevronRight,
  ClipboardList, Clock3, FileHeart, HeartPulse, Menu, Search, ShieldCheck,
  Stethoscope, Video, X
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
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="TeleMedCare home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight">TeleMed<span className="text-teal-700">Care</span></span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#find-care" className="transition hover:text-teal-700">Find care</a>
            <a href="#how-it-works" className="transition hover:text-teal-700">How it works</a>
            <a href="#services" className="transition hover:text-teal-700">Our services</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Log in
            </Link>
            <Link to="/register" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800">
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
              <Link to="/register" className="flex-1 rounded-xl bg-teal-700 px-4 py-2 text-center text-sm font-bold text-white">Create account</Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        <section id="find-care" className="relative overflow-hidden bg-[#f0f8f6]">
          <div className="absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-teal-100/70 blur-3xl" />
          <div className="absolute -bottom-48 left-1/3 h-[420px] w-[420px] rounded-full bg-cyan-100/60 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-24">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-teal-800">
                <ShieldCheck className="h-4 w-4" />
                Trusted care, built around you
              </div>
              <h1 className="max-w-2xl text-4xl font-black leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[60px]">
                Good health starts with a <span className="text-teal-700">conversation.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Find verified doctors, book an online consultation, and keep your care journey in one place.
              </p>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  findCare();
                }}
                className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-teal-900/5 sm:flex-row"
              >
                <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <Search className="h-5 w-5 flex-shrink-0 text-teal-700" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Doctor, speciality or health concern"
                    className="w-full border-0 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                    aria-label="Search doctors or specialities"
                  />
                </label>
                <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800">
                  Find a doctor <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Verified clinicians</span>
                <span className="flex items-center gap-1.5"><ClipboardList className="h-4 w-4 text-teal-700" /> Pre-visit symptom brief</span>
                <span className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-teal-700" /> Convenient appointments</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[500px]">
              <div className="absolute -left-7 top-14 hidden h-24 w-24 rounded-3xl border border-teal-100 bg-white/70 lg:block" />
              <div className="relative rounded-[30px] border border-white bg-white p-4 shadow-2xl shadow-teal-900/10 sm:p-6">
                <div className="rounded-[24px] bg-[#0f4e4b] p-5 text-white sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-200">Your care, connected</p>
                      <h2 className="mt-2 text-2xl font-bold leading-tight">A doctor is closer than you think.</h2>
                    </div>
                    <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-white/10">
                      <ClipboardList className="h-5 w-5 text-teal-100" />
                    </span>
                  </div>
                  <div className="mt-7 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-sm font-black text-teal-900">DR</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">Care from verified doctors</p>
                      <p className="mt-0.5 text-xs text-teal-100">Explore clinicians and prepare for your visit</p>
                    </div>
                    <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-300" />
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {['Find care', 'Prepare visit', 'Follow up'].map((step, index) => (
                      <div key={step} className="rounded-xl bg-white/10 px-2 py-3 text-center">
                        <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-teal-200 text-[11px] font-black text-teal-950">{index + 1}</span>
                        <span className="mt-2 block text-[10px] font-semibold text-teal-50 sm:text-xs">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 px-2 pt-5">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Healthcare that follows through</p>
                    <p className="mt-1 text-xs text-slate-500">Appointments, care notes and prescriptions together.</p>
                  </div>
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><FileHeart className="h-5 w-5" /></span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Explore care</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">What can we help with today?</h2>
            </div>
            <button type="button" onClick={() => findCare('')} className="inline-flex items-center gap-1 text-sm font-bold text-teal-700 hover:text-teal-900">
              Browse all doctors <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {specialties.map(({ name, detail, icon: Icon }) => (
              <button
                type="button"
                key={name}
                onClick={() => findCare(name)}
                className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-900/5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white"><Icon className="h-5 w-5" /></span>
                <span className="mt-4 block font-bold text-slate-900">{name}</span>
                <span className="mt-1 block text-sm text-slate-500">{detail}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">Explore doctors <ArrowRight className="h-3.5 w-3.5" /></span>
              </button>
            ))}
          </div>
        </section>

        <section id="services" className="border-y border-slate-100 bg-[#f8fafc]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">One connected experience</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">More than a video call.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">Support before, during and after your appointment—with practical tools for patients and clinicians.</p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {careFeatures.map(({ title, detail, icon: Icon }) => (
                <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" /></span>
                  <div><h3 className="font-bold text-slate-900">{title}</h3><p className="mt-1 text-sm leading-5 text-slate-500">{detail}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 rounded-[28px] bg-[#0f4e4b] p-7 text-white sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-200">Simple from the start</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Start your next step toward better care.</h2>
              <p className="mt-3 text-sm leading-6 text-teal-50">Create an account to find a doctor, book a consultation and manage your care in one place.</p>
            </div>
            <button type="button" onClick={() => findCare('')} className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50">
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
