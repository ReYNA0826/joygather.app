// Own build config (replaces @lovable.dev/vite-tanstack-config). Production builds target Vercel
// through nitro; `NITRO_PRESET` can override the target without touching this file.
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const envDefine = Object.fromEntries(
    Object.entries(env).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]),
  );

  const preset = process.env["NITRO_PRESET"] ?? "vercel";
  // Where the browser files end up: the service worker must be generated next to them.
  const clientDir = preset === "vercel" ? ".vercel/output/static" : "dist/client";

  return {
    define: envDefine,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
    },
    server: { host: "::", port: 8080 },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // Server-only code must never reach the browser bundle.
        importProtection: { behavior: "error", client: { files: ["**/server/**"], specifiers: ["server-only"] } },
        // src/server.ts is our SSR error wrapper around TanStack Start's server entry.
        server: { entry: "server" },
      }),
      ...(command === "build" ? [nitro({ preset })] : []),
      viteReact(),
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        filename: "sw.js",
        outDir: clientDir,
        manifest: false,
        workbox: {
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,svg,png,woff2}", "offline.html"],
          // Network-first page handling with an offline fallback page (see public/offline-nav.js).
          importScripts: ["/offline-nav.js"],
        },
      }),
    ],
  };
});
