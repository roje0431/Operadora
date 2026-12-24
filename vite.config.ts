// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

const externalVercelBuild = process.env['VERCEL'] === '1'
  && process.env['LOVABLE_SANDBOX'] !== '1'
  && !process.env['DEV_SERVER__PROJECT_PATH'];

export default defineConfig({
  // External Vercel builds emit its server functions and static assets together.
  // Lovable builds retain their managed Workers target.
  ...(externalVercelBuild ? { nitro: { preset: 'vercel' } } : {}),
  vite: {
    plugins: [VitePWA({
      strategies: "generateSW",
      outDir: externalVercelBuild ? ".vercel/output/static" : "dist/client", filename: "sw.js",
      injectRegister: null, registerType: "autoUpdate", devOptions: { enabled: false },
      manifest: false,
      workbox: {
        navigateFallback: null, globPatterns: ["**/*.{js,css,png,svg,woff2}"],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.startsWith("/api/") || url.pathname.startsWith("/_serverFn/") || url.pathname.startsWith("/~oauth"), handler: "NetworkOnly" },
          { urlPattern: ({ request }) => request.mode === "navigate", handler: "NetworkOnly" },
          { urlPattern: ({ url }) => url.origin === self.location.origin && /\/assets\/.+[-.][a-zA-Z0-9_-]{8,}\.(js|css|woff2)$/.test(url.pathname), handler: "CacheFirst" },
        ],
      },
    })],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
