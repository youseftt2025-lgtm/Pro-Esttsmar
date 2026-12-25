import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { BilingualText, Locale } from '../types/domain';
import { arMessages, type MessageCatalog } from './ar';
import { enMessages } from './en';

interface I18nContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: MessageCatalog;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  pick: (text: BilingualText) => string;
  formatCairoDate: (iso: string, includeTime?: boolean) => string;
}

const LOCALE_STORAGE_KEY = 'auj_ui_locale_pref'; // UI language preference ONLY (zero auth tokens!)

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'ar';
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored === 'en' ? 'en' : 'ar';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale, dir]);

  const setLocale = (next: Locale) => setLocaleState(next);
  const toggleLocale = () => setLocaleState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  const pick = (text: BilingualText) => (locale === 'ar' ? text.ar : text.en);

  const formatCairoDate = (iso: string, includeTime = false) => {
    try {
      const date = new Date(iso);
      const formatter = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(includeTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
      });
      return formatter.format(date);
    } catch {
      return iso;
    }
  };

  const t = locale === 'ar' ? arMessages : enMessages;

  return (
    <I18nContext.Provider value={{ locale, dir, t, setLocale, toggleLocale, pick, formatCairoDate }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
