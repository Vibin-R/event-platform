import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const api = process.env.API_URL || "http://localhost:5000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Same origin in the browser, so the session cookie just works.
    proxy: { "/api": api, "/uploads": api },
    fs: { allow: [".."] }, // for ../shared
  },
});
