import en from './en';
import ta from './ta';
import te from './te';
import hi from './hi';
import ml from './ml';
import kn from './kn';

export const DEFAULT_LANGUAGE = 'EN';

export const SUPPORTED_LANGUAGES = [
  {
    code: 'EN',
    htmlLang: 'en',
    englishName: 'English',
    nativeName: 'English',
    label: 'Default • Latin',
    shortBadge: 'EN',
  },
  {
    code: 'Tamil',
    htmlLang: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    label: 'தமிழ் • Tamil',
    shortBadge: 'TA',
  },
  {
    code: 'Telugu',
    htmlLang: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    label: 'తెలుగు • Telugu',
    shortBadge: 'TE',
  },
  {
    code: 'Hindi',
    htmlLang: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    label: 'हिन्दी • Hindi',
    shortBadge: 'HI',
  },
  {
    code: 'Malayalam',
    htmlLang: 'ml',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    label: 'മലയാളം • Malayalam',
    shortBadge: 'ML',
  },
  {
    code: 'Kannada',
    htmlLang: 'kn',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    label: 'ಕನ್ನಡ • Kannada',
    shortBadge: 'KN',
  },
];

export const locales = {
  EN: en,
  Tamil: ta,
  Telugu: te,
  Hindi: hi,
  Malayalam: ml,
  Kannada: kn,
};
