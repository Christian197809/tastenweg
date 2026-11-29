import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages liefert die App unter /tastenweg/ aus; lokal unter /.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig(({ command, mode }) => ({
  base,
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
  },
  plugins: [
    preact(),
    // Web MIDI braucht HTTPS. Im Heimnetz (https://<Mac-IP>:5173) mit selbst signiertem Zertifikat.
    // `--mode http` (nur für den lokalen Browser-Check) schaltet HTTPS ab.
    command === 'serve' && mode !== 'http' ? basicSsl() : null,
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Tastenweg – Klavier lernen',
        short_name: 'Tastenweg',
        description: 'Geführter Klavier-Lernpfad mit MIDI-Anbindung',
        lang: 'de',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#07080a',
        theme_color: '#07080a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            // Flügel-Samples für die Lautsprecher-Ausgabe: einmal laden, dann offline.
            urlPattern: /^https:\/\/tonejs\.github\.io\/audio\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'klavier-samples',
              expiration: { maxEntries: 80 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'schriften', cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  // VexFlow inkl. Notenschrift-Font ist ~1 MB groß und wird nur bei Bedarf geladen.
  build: { chunkSizeWarningLimit: 1100 },
  server: { host: true, port: 5173 },
  test: { environment: 'node' },
}));
