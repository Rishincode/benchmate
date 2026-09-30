/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Set BASE_PATH=/repo-name/ when hosting under a sub-path, e.g. GitHub Pages.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    // Installable, works offline. Everything is stored locally so the app is fully usable without a network.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Benchmate — study planner',
        short_name: 'Benchmate',
        description: 'The study planner that does the maths: bunk budget, start-by dates, fade map, doubt log and a weekly receipt.',
        theme_color: '#1b1a17',
        background_color: '#f3efe6',
        display: 'standalone',
        // start_url and scope default to the base path.
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Only precache the Latin font files; other scripts load on demand if ever needed.
        globIgnores: ['**/*{cyrillic,greek,vietnamese,devanagari}*'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
