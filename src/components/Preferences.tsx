import type { CSSProperties } from "react";
import { useI18n } from "../i18n/I18nContext";
import { LOCALES } from "../i18n/messages";
import { useTheme } from "../lib/theme";

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="4.2" />
      <g strokeLinecap="round">
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      </g>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z" />
    </svg>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const label = dark ? t.preferences.toLight : t.preferences.toDark;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      title={label}
      className={`theme-toggle ${dark ? "is-dark" : ""}`}
      onClick={toggle}
    >
      <span className="theme-toggle-track">
        <span className="theme-toggle-thumb">
          <SunIcon />
          <MoonIcon />
        </span>
      </span>
    </button>
  );
}

export function LanguageToggle() {
  const { t, locale, setLocale } = useI18n();
  const index = LOCALES.findIndex(l => l.value === locale);

  return (
    <div className="lang-toggle" role="radiogroup" aria-label={t.preferences.language} style={{ "--index": index } as CSSProperties}>
      <span className="lang-toggle-indicator" aria-hidden />
      {LOCALES.map(l => (
        <button
          key={l.value}
          type="button"
          role="radio"
          aria-checked={l.value === locale}
          title={l.name}
          lang={l.intl}
          onClick={() => setLocale(l.value)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function Preferences() {
  return (
    <div className="preferences">
      <LanguageToggle />
      <ThemeToggle />
    </div>
  );
}
