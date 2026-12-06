import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/translations';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [currentLang, setCurrentLang] = useState(localStorage.getItem('telemed_lang') || 'EN');

  useEffect(() => {
    localStorage.setItem('telemed_lang', currentLang);
  }, [currentLang]);

  const t = (key) => {
    return translations[currentLang]?.[key] || translations['EN']?.[key] || key;
  };

  const getBilingual = (enKey, langKey) => {
    if (currentLang === 'EN') return t(enKey);
    return `${translations['EN'][enKey]} / ${t(langKey || enKey)}`;
  };

  return (
    <LanguageContext.Provider value={{ currentLang, setCurrentLang, t, getBilingual }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
