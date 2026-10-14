export const config = {
  apiUrl: (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "",
  googleHd: import.meta.env.VITE_GOOGLE_HD ?? "",
  authDevBypass: import.meta.env.DEV && import.meta.env.VITE_AUTH_DEV_BYPASS === "true",
  // Login com o Google: ligado por padrão; "false" esconde o botão (ex.: enquanto o Google estiver indisponível).
  googleLoginEnabled: import.meta.env.VITE_GOOGLE_LOGIN_ENABLED !== "false",
  // Login com e-mail + senha compartilhada (POST /auth/login): só aparece com "true".
  passwordLoginEnabled: import.meta.env.VITE_PASSWORD_LOGIN_ENABLED === "true",
};
