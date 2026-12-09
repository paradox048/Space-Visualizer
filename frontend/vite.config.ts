import { defineConfig } from "vite";

// During development, anything under /api is forwarded to the FastAPI server
// from step 1, so the browser only ever talks to one address.
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
