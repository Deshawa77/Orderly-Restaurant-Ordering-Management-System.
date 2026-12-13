import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// The API has no CORS headers, so in development Vite forwards every
// /api request to the Node backend. The browser only ever talks to one
// origin, the same way Nginx does it in the Docker setup (see nginx.conf).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.API_PROXY_TARGET || "http://localhost:8080";

  return {
    plugins: [react()],
    build: {
      // three.js is ~250 KB gzipped and already lazy-loaded in its own chunk
      chunkSizeWarningLimit: 1000,
    },
    server: {
      port: 5173,
      host: true,
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
