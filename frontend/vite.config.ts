import { defineConfig } from "vite";

// During development, anything under /api is forwarded to the FastAPI server
// from step 1, so the browser only ever talks to one address.
//
// VITE_BASE sets the folder the built site lives in. GitHub Pages serves a
// project at /<repo name>/, so the demo workflow sets it to that; normally
// it's the site root.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
