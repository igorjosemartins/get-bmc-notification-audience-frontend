import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoginError } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { Preferences } from "./Preferences";

export function LoginScreen() {
  const { ready, notice, renderButton, googleLoginEnabled, passwordLoginEnabled } = useAuth();
  const { t, intlLocale } = useI18n();
  const buttonRef = useRef<HTMLDivElement>(null);

  // Redesenha o botão do Google ao trocar de idioma.
  useEffect(() => {
    if (googleLoginEnabled && ready && buttonRef.current) renderButton(buttonRef.current, intlLocale);
  }, [googleLoginEnabled, ready, renderButton, intlLocale]);

  return (
    <main className="login">
      <div className="login-preferences">
        <Preferences />
      </div>
      <div className="card login-card">
        <h1>{t.appTitle}</h1>
        <p className="muted">{t.login.subtitle}</p>
        {notice && <p className="alert alert-warning">{t.authNotices[notice]}</p>}

        {passwordLoginEnabled && <PasswordLoginForm />}

        {passwordLoginEnabled && googleLoginEnabled && <p className="login-divider">{t.login.or}</p>}

        {googleLoginEnabled &&
          (ready ? <div ref={buttonRef} className="google-button" /> : <p className="muted">{t.login.loading}</p>)}
        {googleLoginEnabled && <p className="hint">{t.login.hint}</p>}

        {!passwordLoginEnabled && !googleLoginEnabled && <p className="alert alert-error">{t.login.noMethod}</p>}
      </div>
    </main>
  );
}

function PasswordLoginForm() {
  const { loginWithPassword } = useAuth();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await loginWithPassword(email.trim(), password);
    } catch (err) {
      setPassword("");
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  function errorMessage(err: unknown) {
    if (!(err instanceof LoginError)) return t.unexpectedError;
    if (err.kind === "invalid" && err.detail) return t.invalidDetail(err.detail);
    if (err.kind === "tooManyAttempts") return t.login.errors.tooManyAttempts(Math.ceil((err.retryAfterSeconds ?? 900) / 60));
    return t.login.errors[err.kind];
  }

  return (
    <form className="login-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="login-email">{t.login.email}</label>
        <input
          id="login-email"
          type="email"
          autoComplete="username"
          placeholder={t.login.emailPlaceholder}
          value={email}
          onChange={e => setEmail(e.target.value)}
          disabled={submitting}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="login-password">{t.login.password}</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          disabled={submitting}
          required
        />
      </div>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting || !email.trim() || !password}>
        {submitting ? t.login.submitting : t.login.submit}
      </button>
      <p className="hint">{t.login.passwordHint}</p>
    </form>
  );
}
