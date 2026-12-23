import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative paths let one build work from a GitHub Pages subfolder, from the
  // root of another host, and from a local server with no internet.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000, // Phaser itself is about 1.5 MB before compression
  },
  plugins: [
    VitePWA({
      // A new version waits until the game says it is a good moment (src/updates.js).
      registerType: 'prompt',
      injectRegister: false,
      scope: './',
      includeManifestIcons: false, // already matched by the patterns below
      manifest: {
        id: './',
        name: 'Mirror Rival',
        short_name: 'Mirror Rival',
        description: 'A 2D fighting game where your reflection learns how you fight.',
        start_url: './',
        scope: './',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'landscape',
        background_color: '#05060d',
        theme_color: '#05060d',
        categories: ['games'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The whole game is saved on the first visit, so it then works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4_000_000,
        ignoreURLParametersMatching: [/.*/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
