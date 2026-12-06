import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, locales } from '../locales';
import { useAuth } from './useAuth';

const LanguageContext = createContext(null);

const accountLangKey = (user) => {
  const uid = user?.id || user?.email;
  return uid ? `telemed_lang_pref_${uid}` : null;
};

const isSupported = (code) => Boolean(code && Object.prototype.hasOwnProperty.call(locales, code));

export const LanguageProvider = ({ children }) => {
  const auth = useAuth();
  const user = auth?.user || null;
  const userKey = accountLangKey(user);

  const [currentLang, setCurrentLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('telemed_lang');
      return isSupported(saved) ? saved : DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  });

  // Load patient-specific saved preference on login/user change; default to English on first login or logout
  useEffect(() => {
    if (!userKey) {
      setCurrentLangState(DEFAULT_LANGUAGE);
      return;
    }
    try {
      const savedForUser = localStorage.getItem(userKey);
      if (isSupported(savedForUser)) {
        setCurrentLangState(savedForUser);
        localStorage.setItem('telemed_lang', savedForUser);
      } else {
        setCurrentLangState(DEFAULT_LANGUAGE);
        localStorage.setItem('telemed_lang', DEFAULT_LANGUAGE);
      }
    } catch {
      setCurrentLangState(DEFAULT_LANGUAGE);
    }
  }, [userKey]);

  const setCurrentLang = useCallback(
    (nextLang) => {
      const resolved = isSupported(nextLang) ? nextLang : DEFAULT_LANGUAGE;
      setCurrentLangState(resolved);
      try {
        localStorage.setItem('telemed_lang', resolved);
        if (userKey) {
          localStorage.setItem(userKey, resolved);
        }
      } catch {
        // Ignore storage quota errors
      }
    },
    [userKey]
  );

  const activeLanguageMeta = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) || SUPPORTED_LANGUAGES[0],
    [currentLang]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLanguageMeta.htmlLang || 'en';
    }
  }, [activeLanguageMeta]);

  const t = useCallback(
    (key, params) => {
      let text = locales[currentLang]?.[key] ?? locales[DEFAULT_LANGUAGE]?.[key] ?? key;
      if (params && typeof text === 'string') {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? ''));
        });
      }
      return text;
    },
    [currentLang]
  );

  const getBilingual = useCallback(
    (enKey, langKey) => {
      if (currentLang === DEFAULT_LANGUAGE) return t(enKey);
      return t(langKey || enKey);
    },
    [currentLang, t]
  );

  const value = useMemo(
    () => ({
      currentLang,
      setCurrentLang,
      t,
      getBilingual,
      languages: SUPPORTED_LANGUAGES,
      activeLanguageMeta,
    }),
    [currentLang, setCurrentLang, t, getBilingual, activeLanguageMeta]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => useContext(LanguageContext);
