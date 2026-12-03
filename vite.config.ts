/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      workbox: {
        // Par défaut, woff2 et images ne sont PAS précachés : sans ce réglage, ils disparaissent hors ligne (T-05).
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff2,json,ico,webmanifest}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // /api/* n'est jamais mis en cache (ARCHITECTURE §6.1).
            urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
            handler: "NetworkOnly",
          },
        ],
      },
      manifest: {
        name: "Time Portal 2046",
        short_name: "Time Portal",
        description: "Musée des réussites de l'Humanité, jouable hors ligne.",
        lang: "fr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#0B1B4D",
        theme_color: "#0B1B4D",
        // Icônes 192/512/maskable à fournir par Meymate dans public/icons/ (requis pour l'installation).
        icons: [],
      },
    }),
  ],
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
