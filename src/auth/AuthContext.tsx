import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { config } from "../config";
import { loginWithPassword as postLogin } from "../api";
import type { AuthNotice } from "../i18n/messages";

export interface User {
  email: string;
  name?: string;
  picture?: string;
}

interface Session {
  token: string;
  user: User;
  expiresAt: number;
}

interface AuthState {
  /** GIS carregou e foi inicializado (ou o bypass está ativo). */
  ready: boolean;
  user: User | null;
  token: string | null;
  /** Aviso mostrado na tela de login (sessão expirada, conta de fora do domínio...). */
  notice: AuthNotice | null;
  devBypass: boolean;
  /** Métodos de login exibidos na tela (VITE_GOOGLE_LOGIN_ENABLED / VITE_PASSWORD_LOGIN_ENABLED). */
  googleLoginEnabled: boolean;
  passwordLoginEnabled: boolean;
  renderButton: (el: HTMLElement, locale: string) => void;
  /** E-mail da empresa + senha compartilhada. Lança LoginError (api.ts) quando falha. */
  loginWithPassword: (email: string, password: string) => Promise<void>;
  logout: (notice?: AuthNotice) => void;
  /** Chamar quando a API responder 401: descarta o token e tenta relogar em silêncio. */
  handleUnauthorized: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

// Só o token fica no sessionStorage (some ao fechar a aba). Nunca dados da base.
// Pode ser o ID token do Google ou o token de sessão da API (login com senha): os dois são JWT com `email` e `exp`.
const STORAGE_KEY = "bmc-audience:id-token";
// Descarta o token um pouco antes de expirar para não mandar um token vencido.
const EXPIRY_MARGIN_MS = 60_000;

function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(payload)
        .split("")
        .map(c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function toSession(token: string): Session | null {
  const claims = decodeJwt(token);
  if (!claims || typeof claims.email !== "string" || typeof claims.exp !== "number") return null;
  const expiresAt = claims.exp * 1000;
  if (expiresAt - EXPIRY_MARGIN_MS <= Date.now()) return null;
  return {
    token,
    expiresAt,
    user: {
      email: claims.email,
      name: typeof claims.name === "string" ? claims.name : undefined,
      picture: typeof claims.picture === "string" ? claims.picture : undefined,
    },
  };
}

function readStoredSession() {
  try {
    const token = sessionStorage.getItem(STORAGE_KEY);
    return token ? toSession(token) : null;
  } catch {
    return null;
  }
}

function storeToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // sessionStorage indisponível: o token fica só em memória.
  }
}

function waitForGis(timeoutMs = 10_000) {
  return new Promise<typeof google.accounts.id>((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else if (Date.now() - started > timeoutMs) reject(new Error("Google Identity Services não carregou"));
      else setTimeout(check, 100);
    };
    check();
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const devBypass = config.authDevBypass;
  const { googleLoginEnabled, passwordLoginEnabled } = config;
  const [session, setSession] = useState<Session | null>(() => (devBypass ? null : readStoredSession()));
  const [ready, setReady] = useState(devBypass);
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const gisRef = useRef<typeof google.accounts.id | null>(null);

  const setToken = useCallback((token: string | null) => {
    const next = token ? toSession(token) : null;
    storeToken(next?.token ?? null);
    setSession(next);
  }, []);

  useEffect(() => {
    if (devBypass) return;
    if (!googleLoginEnabled) {
      setReady(true);
      return;
    }
    if (!config.googleClientId) {
      setNotice("missingClientId");
      setReady(true);
      return;
    }
    let cancelled = false;
    waitForGis()
      .then(gis => {
        if (cancelled) return;
        gis.initialize({
          client_id: config.googleClientId,
          hd: config.googleHd || undefined,
          auto_select: true,
          use_fedcm_for_prompt: true,
          callback: ({ credential }) => {
            setNotice(null);
            setToken(credential);
          },
        });
        gisRef.current = gis;
        setReady(true);
        if (!readStoredSession()) gis.prompt();
      })
      .catch(() => {
        if (cancelled) return;
        setNotice("gisFailed");
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [devBypass, googleLoginEnabled, setToken]);

  // Ao vencer (1h no Google, 8h no login com senha), descarta o token. Só o Google renova em silêncio (auto_select).
  useEffect(() => {
    if (!session) return;
    const ms = session.expiresAt - EXPIRY_MARGIN_MS - Date.now();
    const timer = setTimeout(() => {
      setToken(null);
      setNotice("sessionExpired");
      gisRef.current?.prompt();
    }, Math.max(ms, 0));
    return () => clearTimeout(timer);
  }, [session, setToken]);

  const renderButton = useCallback((el: HTMLElement, locale: string) => {
    el.replaceChildren();
    gisRef.current?.renderButton(el, { theme: "outline", size: "large", text: "signin_with", shape: "pill", locale });
  }, []);

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      const { token } = await postLogin(email, password);
      setNotice(null);
      setToken(token);
    },
    [setToken],
  );

  const logout = useCallback(
    (next?: AuthNotice) => {
      gisRef.current?.disableAutoSelect();
      setToken(null);
      setNotice(next ?? null);
    },
    [setToken],
  );

  const handleUnauthorized = useCallback(() => {
    setToken(null);
    setNotice("sessionExpired");
    gisRef.current?.prompt();
  }, [setToken]);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      devBypass,
      user: devBypass ? { email: "dev-bypass" } : session?.user ?? null,
      token: session?.token ?? null,
      notice,
      googleLoginEnabled,
      passwordLoginEnabled,
      renderButton,
      loginWithPassword,
      logout,
      handleUnauthorized,
    }),
    [
      ready,
      devBypass,
      session,
      notice,
      googleLoginEnabled,
      passwordLoginEnabled,
      renderButton,
      loginWithPassword,
      logout,
      handleUnauthorized,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
