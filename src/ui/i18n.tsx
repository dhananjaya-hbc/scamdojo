import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LOCALE, isLocale, type Locale } from '../i18n/locales';
import { STRINGS, type UiStrings } from '../i18n/strings';
import { localize } from '../engine/game';
import type { LocalizedText } from '../engine/types';
import { readStorage, writeStorage } from './storage';

interface I18n {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: UiStrings;
  /** Localize scam content. */
  tx: (text: LocalizedText) => string;
}

const I18nContext = createContext<I18n | null>(null);
const KEY = 'scamdojo:locale';

export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (initial) return initial;
    const saved = readStorage(KEY);
    return isLocale(saved) ? saved : DEFAULT_LOCALE;
  });

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    writeStorage(KEY, l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18n>(
    () => ({ locale, setLocale, t: STRINGS[locale], tx: (text) => localize(text, locale) }),
    [locale, setLocale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
