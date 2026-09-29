import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A porta 5173 precisa estar em CORS_ORIGINS no .env da API.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
