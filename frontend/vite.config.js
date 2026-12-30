import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const to = (target, path) => ({ target, rewrite: (p) => p.replace(/^\/api\/[a-z]+/, path) });

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/incidents": to("http://localhost:8083", "/incidents"),
      "/api/faults": to("http://localhost:8082", "/faults"),
      "/api/agent": to("http://localhost:8000", ""),
      "/api/auth": to("http://localhost:8083", "/auth"),
    },
  },
});
