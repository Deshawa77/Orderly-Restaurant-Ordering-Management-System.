import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// The API has no CORS headers, so in development Vite forwards every
// /api request to the Node backend. The browser only ever talks to one
// origin, the same way Nginx does it in the Docker setup (see nginx.conf).
// Ports and the API address live in .env (see .env.example).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = Number(env.WEB_PORT) || 5173;
  const apiTarget = env.API_PROXY_TARGET || "http://localhost:8080";

  return {
    plugins: [react()],
    build: {
      // three.js is ~250 KB gzipped and already lazy-loaded in its own chunk
      chunkSizeWarningLimit: 1000,
    },
    server: {
      port,
      strictPort: true,
      host: true,
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
          ws: true, // the live delivery updates (Socket.io) use a WebSocket
        },
      },
    },
    preview: {
      port,
      strictPort: true,
    },
  };
});
