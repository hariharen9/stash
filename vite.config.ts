import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifest: {
        name: "Stash",
        short_name: "Stash",
        description: "Save it, find it. Self-hosted save-for-later app.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#fff3d6",
        theme_color: "#ffd93d",
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/icon-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        share_target: {
          action: "/share",
          method: "POST",
          enctype: "multipart/form-data",
          params: {
            title: "title",
            text: "text",
            url: "url",
            files: [
              {
                name: "media",
                accept: ["image/*"],
              },
            ],
          },
        },
      },
      devOptions: {
        enabled: true,
        type: "module",
      },
    }),
  ],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
