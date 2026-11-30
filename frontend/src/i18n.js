import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../public/locales/en/translation.json';
import ar from '../public/locales/ar/translation.json';

const resources = {
  en: {
    translation: en,
  },
  ar: {
    translation: ar,
  },
};

// Get initial language from localStorage, default to Arabic
const getInitialLanguage = () => {
  if (typeof window !== 'undefined') {
    const savedLang = localStorage.getItem('lang');
    return savedLang === 'en' ? 'en' : 'ar';
  }
  return 'ar';
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: getInitialLanguage(),
    fallbackLng: 'ar',
    interpolation: {
      escapeValue: false,
      prefix: '{',
      suffix: '}',
      format: (value, format, lng) => {
        if (format === 'number') return value.toString();
        return value;
      },
    },
    react: {
      useSuspense: false,
    },
    debug: false, // Set to true for debugging
  });

export default i18n;

