/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GOOGLE_CLIENT_ID: string;
  readonly VITE_GOOGLE_HD?: string;
  readonly VITE_AUTH_DEV_BYPASS?: string;
  readonly VITE_GOOGLE_LOGIN_ENABLED?: string;
  readonly VITE_PASSWORD_LOGIN_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
