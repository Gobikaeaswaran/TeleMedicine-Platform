import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { 
  Search, Bell, ChevronDown, Activity, Globe, Check 
} from 'lucide-react';

const TopHeader = ({ portalTitle = "TelemediCare", subtitle = "", roleLabel = "Patient" }) => {
  const { user } = useAuth();
  const { currentLang, setCurrentLang } = useLanguage();
  const [langDropdown, setLangDropdown] = useState(false);
  const navigate = useNavigate();

  const languages = [
    { code: 'EN', name: 'English' },
    { code: 'Tamil', name: 'தமிழ் (Tamil)' },
    { code: 'Hindi', name: 'हिंदी (Hindi)' },
    { code: 'Telugu', name: 'తెలుగు (Telugu)' },
    { code: 'Malayalam', name: 'മലയാളം (Malayalam)' },
    { code: 'Kannada', name: 'ಕನ್ನಡ (Kannada)' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Brand & Portal Title */}
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
        <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-md">
          <Activity className="w-6 h-6 stroke-[2.5]" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-black text-teal-800 tracking-tight">{portalTitle}</span>
            {roleLabel && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                {roleLabel}
              </span>
            )}
          </div>
          {subtitle && <p className="text-[11px] text-slate-500 font-medium">{subtitle}</p>}
        </div>
      </div>

      {/* Right Controls: Search, Notifications, Language, Profile */}
      <div className="flex items-center space-x-4">
        <button className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
          <Search className="w-5 h-5" />
        </button>
        <button className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500"></span>
        </button>

        {/* Language Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setLangDropdown(!langDropdown)}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-all shadow-xs"
          >
            <Globe className="w-3.5 h-3.5 text-teal-600" />
            <span>{currentLang}</span>
            <ChevronDown className="w-3 h-3 text-slate-400 ml-1" />
          </button>

          {langDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Select Language
              </div>
              {languages.map((l) => (
                <button
                  key={l.code}
                  onClick={() => {
                    setCurrentLang(l.code);
                    setLangDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs font-medium flex items-center justify-between hover:bg-teal-50 ${
                    currentLang === l.code ? 'text-teal-700 font-bold bg-teal-50/60' : 'text-slate-700'
                  }`}
                >
                  <span>{l.name}</span>
                  {currentLang === l.code && <Check className="w-3.5 h-3.5 text-teal-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Profile Card */}
        <div className="flex items-center space-x-3 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-teal-100 border-2 border-teal-500 flex items-center justify-center text-teal-800 font-bold text-xs shadow-xs">
            {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-slate-800 leading-tight">{user?.fullName || 'User Profile'}</p>
            <p className="text-[10px] text-teal-700 font-medium capitalize">{user?.role || 'Guest'}</p>
          </div>
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
            Live
          </span>
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
