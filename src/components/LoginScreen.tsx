import { useEffect, useRef } from "react";
import { useAuth } from "../auth/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { Preferences } from "./Preferences";

export function LoginScreen() {
  const { ready, notice, renderButton } = useAuth();
  const { t, intlLocale } = useI18n();
  const buttonRef = useRef<HTMLDivElement>(null);

  // Redesenha o botão do Google ao trocar de idioma.
  useEffect(() => {
    if (ready && buttonRef.current) renderButton(buttonRef.current, intlLocale);
  }, [ready, renderButton, intlLocale]);

  return (
    <main className="login">
      <div className="login-preferences">
        <Preferences />
      </div>
      <div className="card login-card">
        <h1>{t.appTitle}</h1>
        <p className="muted">{t.login.subtitle}</p>
        {notice && <p className="alert alert-warning">{t.authNotices[notice]}</p>}
        {ready ? <div ref={buttonRef} className="google-button" /> : <p className="muted">{t.login.loading}</p>}
        <p className="hint">{t.login.hint}</p>
      </div>
    </main>
  );
}
