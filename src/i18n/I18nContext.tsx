import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LOCALES, MESSAGES, type Locale, type Messages } from "./messages";

interface I18nState {
  locale: Locale;
  /** Locale para Intl (números, horários) e para o botão do Google. */
  intlLocale: string;
  t: Messages;
  setLocale: (locale: Locale) => void;
  formatNumber: (n: number) => string;
}

const I18nContext = createContext<I18nState | null>(null);

const STORAGE_KEY = "bmc-audience:locale";

const isLocale = (value: unknown): value is Locale => LOCALES.some(l => l.value === value);

function initialLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // localStorage indisponível: segue para o idioma do navegador.
  }
  const browser = navigator.language.slice(0, 2).toLowerCase();
  return isLocale(browser) ? browser : "pt";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Preferência só nesta sessão.
    }
  }, []);

  const value = useMemo<I18nState>(() => {
    const intlLocale = LOCALES.find(l => l.value === locale)!.intl;
    const numberFormat = new Intl.NumberFormat(intlLocale);
    return { locale, intlLocale, t: MESSAGES[locale], setLocale, formatNumber: n => numberFormat.format(n) };
  }, [locale, setLocale]);

  useEffect(() => {
    document.documentElement.lang = value.intlLocale;
    document.title = value.t.appTitle;
  }, [value]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n precisa estar dentro de <I18nProvider>");
  return ctx;
}
