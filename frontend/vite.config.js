import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";
import tailwindConfig from "./tailwind.config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const toPosix = (p) => p.replace(/\\/g, "/");

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          ...tailwindConfig,
          content: [
            toPosix(path.resolve(__dirname, "index.html")),
            toPosix(path.resolve(__dirname, "src/**/*.{js,ts,jsx,tsx}")),
          ],
        }),
        autoprefixer(),
      ],
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/auth": "http://localhost:5000",
      "/transactions": "http://localhost:5000",
      "/categories": "http://localhost:5000",
      "/budgets": "http://localhost:5000",
      "/upload": "http://localhost:5000",
      "/admin": "http://localhost:5000",
      "/uploads": "http://localhost:5000",
      "/docs": "http://localhost:5000",
    },
  },
});
