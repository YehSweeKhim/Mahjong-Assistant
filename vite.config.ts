/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** The installed app and its offline cache: after one visit everything the app needs is on the phone. */
const pwa = VitePWA({
  // A new version takes over on the next visit, with no prompt: the app keeps nothing that a reload would lose
  registerType: 'autoUpdate',
  manifest: {
    name: 'Mahjong SG',
    short_name: 'Mahjong SG',
    description: 'Singapore mahjong payouts, and every way to win',
    lang: 'en-SG',
    // These paths are relative to the manifest, so the app also works from a folder, as on GitHub Pages
    start_url: '.',
    display: 'standalone',
    theme_color: '#F1EBDF',
    background_color: '#F1EBDF',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // Everything built, plus the latin woff2 fonts only: the latin-ext, Vietnamese and woff copies would add
    // about 350 kB to the offline cache for characters the app never shows
    globPatterns: ['**/*.{js,css,html,svg,png,webp}', 'assets/*-latin-[0-9]*.woff2'],
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), pwa],
  // `@/` means src/, read from tsconfig.json's paths (Vite's documented resolve.tsconfigPaths)
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    coverage: {
      // Every source file counts, including any that no test ever loads
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
      reporter: ['text', 'html'],
      // A floor just under today's figures, so a change that leaves code untested gets noticed
      thresholds: { lines: 95, statements: 94, functions: 94, branches: 90 },
    },
  },
});
