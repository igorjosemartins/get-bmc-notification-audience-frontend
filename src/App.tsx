import { useAuth } from "./auth/AuthContext";
import { AudienceForm } from "./components/AudienceForm";
import { LoginScreen } from "./components/LoginScreen";
import { Preferences } from "./components/Preferences";
import { useI18n } from "./i18n/I18nContext";

export function App() {
  const { user, devBypass, logout } = useAuth();
  const { t } = useI18n();

  if (!user) return <LoginScreen />;

  return (
    <div className="app">
      <header className="topbar">
        <h1>{t.appTitle}</h1>
        <div className="topbar-right">
          <Preferences />
          <div className="user">
            {user.picture && <img src={user.picture} alt="" referrerPolicy="no-referrer" />}
            <span>{user.email}</span>
            {!devBypass && (
              <button type="button" className="secondary small" onClick={() => logout()}>
                {t.logout}
              </button>
            )}
          </div>
        </div>
      </header>

      {devBypass && <p className="alert alert-warning banner">{t.devBanner}</p>}

      <main className="content">
        <AudienceForm />
      </main>
    </div>
  );
}
