import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Version web iPhone/ordinateur en UN seul fichier HTML (file://, Safari,
// partage par WhatsApp/e-mail) : aucun chunk dynamique séparé (les plugins
// Capacitor web sont inlinés), CSS unique, assets en data-URI.
// Génération : npm run build:web-single (voir scripts/build-web-single.mjs).
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "dist-web-single",
    cssCodeSplit: false,
    assetsInlineLimit: 100 * 1024 * 1024,
    chunkSizeWarningLimit: 4096,
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
