import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Content Security Policy, injected only into the production build (the Vite dev server relies on
// inline scripts for HMR, which this policy would block).
// - connect-src: the site itself and the Abacus visit counter only (src/lib/visits.js). Recipes are never fetched
//   from other sites; users paste them.
// - img-src data:/blob: for recipe photos stored in IndexedDB and shown via object URLs.
// - style-src 'unsafe-inline' for a few React style attributes.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://abacus.jasoncameron.dev",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'"
].join('; ');

function cspPlugin() {
  return {
    name: 'simmer-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    }
  };
}

// base must match the GitHub repo name so assets resolve on GitHub Pages.
export default defineConfig({
  base: '/meal-planner/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [
    react(),
    cspPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo.svg', 'mark.svg', 'apple-touch-icon.png', 'silverlight-mark.svg'],
      manifest: {
        name: 'Simmer — Meal Planner, Recipe Box & Grocery List',
        short_name: 'Simmer',
        description: 'Plan the week, keep your recipes and shop from one grocery list that works offline. Your data stays on your device.',
        theme_color: '#b3202c',
        background_color: '#f6eedb',
        display: 'standalone',
        start_url: '/meal-planner/',
        scope: '/meal-planner/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      },
      workbox: {
        // App shell only: everything the app needs offline (including in the store) is in the bundle, plus the
        // self-hosted fonts in public/fonts.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        navigateFallback: 'index.html',
        // Never cache the anonymous visit counter (cross-origin, see src/lib/visits.js).
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://abacus.jasoncameron.dev',
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js']
  }
});
