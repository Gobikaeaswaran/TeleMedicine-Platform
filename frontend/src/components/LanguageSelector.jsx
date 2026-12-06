import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, GripVertical, Sparkles } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

const LanguageSelector = () => {
  const { currentLang, setCurrentLang, t, languages, activeLanguageMeta } = useLanguage();
  const [open, setOpen] = useState(false);
  const [draggedLang, setDraggedLang] = useState(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSelectLanguage = (code) => {
    setCurrentLang(code);
    setDraggedLang(null);
    setIsDropActive(false);
  };

  const handleDragStart = (e, code) => {
    setDraggedLang(code);
    try {
      e.dataTransfer.setData('text/plain', code);
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      // Fallback via draggedLang state
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDropActive) setIsDropActive(true);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    let droppedCode = draggedLang;
    try {
      const transfer = e.dataTransfer?.getData('text/plain');
      if (transfer) droppedCode = transfer;
    } catch {
      // Fallback to state
    }
    if (droppedCode) {
      handleSelectLanguage(droppedCode);
    } else {
      setIsDropActive(false);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('selectLanguage')}
        aria-expanded={open}
        data-testid="language-selector-trigger"
        className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-teal-300 text-xs font-semibold text-slate-700 transition-all shadow-xs"
      >
        <Globe className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
        <span className="font-bold text-slate-800">{activeLanguageMeta.nativeName}</span>
        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold border border-teal-100">
          {activeLanguageMeta.shortBadge}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('languageSettingsTitle')}
          className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto mt-2 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 z-50 space-y-3.5"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                <Globe className="w-4 h-4 text-teal-600" />
                <span>{t('languageSettingsTitle')}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{t('languageDropHint')}</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-100 text-[10px] font-bold flex-shrink-0">
              {t('languageDragBadge')}
            </span>
          </div>

          {/* Drag-and-Drop Target Zone */}
          <div
            data-testid="language-dropzone"
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDropActive(true);
            }}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDropActive(false)}
            onDrop={handleDrop}
            className={`p-3 rounded-2xl border-2 border-dashed transition-all ${
              isDropActive
                ? 'border-teal-600 bg-teal-100/70 scale-[1.01] shadow-inner'
                : 'border-teal-300 bg-gradient-to-r from-teal-50 to-cyan-50/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 block">
                  {t('languageDropzoneLabel')}
                </span>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-sm font-black text-slate-900">
                    {activeLanguageMeta.nativeName}
                  </span>
                  <span className="text-xs font-semibold text-teal-700">
                    ({activeLanguageMeta.englishName})
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#008170] text-white text-[10px] font-bold shadow-xs">
                <Sparkles className="w-3 h-3" />
                <span>{t('currentlyActive')}</span>
              </span>
            </div>
          </div>

          {/* Draggable + Clickable Language Cards */}
          <div className="grid grid-cols-2 gap-2">
            {languages.map((lang) => {
              const isSelected = currentLang === lang.code;
              const isBeingDragged = draggedLang === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  draggable
                  onDragStart={(e) => handleDragStart(e, lang.code)}
                  onDragEnd={() => {
                    setDraggedLang(null);
                    setIsDropActive(false);
                  }}
                  onClick={() => handleSelectLanguage(lang.code)}
                  data-testid={`lang-option-${lang.code}`}
                  className={`p-2.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'border-teal-500 ring-2 ring-teal-500/20 bg-teal-50/80 shadow-xs'
                      : isBeingDragged
                        ? 'border-teal-300 bg-slate-100 opacity-70'
                        : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {lang.nativeName}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate">
                        {lang.englishName} • {lang.shortBadge}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#008170] text-white flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
