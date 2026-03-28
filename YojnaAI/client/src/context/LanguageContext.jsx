import { createContext, useContext, useState } from 'react';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('en');

  const getName = (scheme) => {
    if (!scheme) return '';
    if (language === 'hi' && scheme.name_hi) return scheme.name_hi;
    if (language === 'mr' && scheme.name_mr) return scheme.name_mr;
    return scheme.name;
  };

  const getDescription = (scheme) => {
    if (!scheme) return '';
    if (language === 'hi' && scheme.description_hi) return scheme.description_hi;
    if (language === 'mr' && scheme.description_mr) return scheme.description_mr;
    return scheme.description || '';
  };

  const langLabels = {
    en: { label: 'EN', full: 'English', flag: '🇬🇧' },
    hi: { label: 'हि', full: 'हिंदी', flag: '🇮🇳' },
    mr: { label: 'मर', full: 'मराठी', flag: '🇮🇳' },
    ta: { label: 'த', full: 'தமிழ்', flag: '🇮🇳' },
    te: { label: 'తె', full: 'తెలుగు', flag: '🇮🇳' },
    bn: { label: 'বাং', full: 'বাংলা', flag: '🇮🇳' },
    gu: { label: 'ગુ', full: 'ગુજરાતી', flag: '🇮🇳' },
    kn: { label: 'ಕ', full: 'ಕನ್ನಡ', flag: '🇮🇳' },
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, getName, getDescription, langLabels }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
