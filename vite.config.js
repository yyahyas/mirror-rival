import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths let one build work from a GitHub Pages subfolder, from the
  // root of another host, and from a local server with no internet.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000, // Phaser itself is about 1.5 MB before compression
  },
});
