import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      usePolling: true,
    },
    proxy: {
      // Dev-only proxy for the legacy API (VITE_BASE_URL=/vas-api/ in .env.development).
      // The backend CORS allowlist no longer includes localhost origins, so
      // requests are routed same-origin through the dev server instead.
      "/vas-api": {
        target: "https://backend.payarena.com",
        changeOrigin: true,
        secure: false, // upstream cert chain is incomplete (missing intermediate)
        rewrite: (path) => path.replace(/^\/vas-api/, ""),
      },
    },
  },
});
