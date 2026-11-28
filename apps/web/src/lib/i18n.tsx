'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Locale = 'en' | 'tr';

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const STORAGE_KEY = 'intentdiff_locale';

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'en',
  setLocale: () => {},
  toggleLocale: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'tr' || saved === 'en') {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  };

  const toggleLocale = () => setLocale(locale === 'en' ? 'tr' : 'en');

  return (
    <LanguageContext.Provider value={{ locale, setLocale, toggleLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLocale() {
  return useContext(LanguageContext);
}

export function LanguageToggle({
  variant = 'landing',
}: {
  variant?: 'landing' | 'studio';
}) {
  const { locale, setLocale } = useLocale();

  if (variant === 'studio') {
    return (
      <div
        role="group"
        aria-label="Language switcher"
        className="inline-flex items-center p-0.5 rounded-full bg-black/50 border border-white/15 font-mono text-xs"
      >
        <button
          type="button"
          onClick={() => setLocale('tr')}
          aria-pressed={locale === 'tr'}
          className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
            locale === 'tr'
              ? 'bg-white text-[#0A0A0D] font-semibold'
              : 'text-[#A1A1A6] hover:text-white'
          }`}
        >
          TR
        </button>
        <button
          type="button"
          onClick={() => setLocale('en')}
          aria-pressed={locale === 'en'}
          className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
            locale === 'en'
              ? 'bg-white text-[#0A0A0D] font-semibold'
              : 'text-[#A1A1A6] hover:text-white'
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="pointer-events-auto inline-flex items-center p-1 rounded-xl bg-white/92 backdrop-blur-xl shadow-[0_10px_30px_-10px_rgba(0,0,0,0.3)] border border-black/[0.08] font-mono text-xs font-semibold"
    >
      <button
        type="button"
        onClick={() => setLocale('tr')}
        aria-pressed={locale === 'tr'}
        className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
          locale === 'tr'
            ? 'bg-[#0A0A0D] text-white shadow-sm'
            : 'text-[#3F3F46] hover:text-[#0A0A0D]'
        }`}
      >
        TR
      </button>
      <button
        type="button"
        onClick={() => setLocale('en')}
        aria-pressed={locale === 'en'}
        className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
          locale === 'en'
            ? 'bg-[#0A0A0D] text-white shadow-sm'
            : 'text-[#3F3F46] hover:text-[#0A0A0D]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
