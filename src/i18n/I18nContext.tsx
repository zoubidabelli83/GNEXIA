import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SupportedLocale } from '../types/index.ts';
import { translations, type TranslationDictionary } from './translations.ts';
import { DEFAULT_LOCALE, getLocaleDirection, type TextDirection } from './types.ts';

const LOCALE_STORAGE_KEY = 'gnexia_locale';

interface I18nContextValue {
  locale: SupportedLocale;
  dir: TextDirection;
  t: TranslationDictionary;
  setLocale: (locale: SupportedLocale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): SupportedLocale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === 'en' || stored === 'fr' || stored === 'ar') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in sandboxed iframes
  }
  return DEFAULT_LOCALE;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(readInitialLocale);
  const dir = getLocaleDirection(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors
    }
  }, [locale, dir]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir,
      t: translations[locale],
      setLocale: setLocaleState,
    }),
    [locale, dir],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
