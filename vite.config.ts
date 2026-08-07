import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo/ggsiueta.png', 'logo/favicon.png', 'og-image.png'],
      manifest: {
        name: 'GuruGamer — Recomendador de Videojuegos',
        short_name: 'GuruGamer',
        description: 'Encuentra tu próximo juego ideal. Análisis de mood, tiempo y mecánicas.',
        theme_color: '#0A0C10',
        background_color: '#0A0C10',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        lang: 'es',
        categories: ['games', 'entertainment'],
        icons: [
          {
            src: '/logo/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/logo/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // Nunca cachear la API ni las queries IGDB.
        navigateFallbackDenylist: [/^\/api\//],
        // Cache-first para assets estáticos (immutable).
        runtimeCaching: [
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|woff2?)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-fonts',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    proxy: {
      // Proxy al CMS (guru-gamer-cms) para evitar CORS en desarrollo.
      // Las llamadas a /api/igdb/* se reenvían a http://localhost:3000
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/three/')) return 'three';
          if (id.includes('node_modules/gsap/')) return 'gsap';
          if (id.includes('node_modules/react/')) return 'react';
        },
      },
    },
  },
  optimizeDeps: {
    include: ['gsap'],
  },
})
