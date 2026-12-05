/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: './src/routes',
      generatedRouteTree: './src/app/routeTree.gen.ts',
    }),
    react(),
    tailwindcss(),
    ...(!process.env.VITEST
      ? [
          cloudflare(),
          VitePWA({
            registerType: 'prompt',
            includeAssets: [
              'favicon.ico',
              'favicon-16x16.png',
              'favicon-32x32.png',
              'apple-touch-icon.png',
              'logo-icon.png',
            ],
            manifest: {
              id: '/',
              name: 'Monitor de Promos',
              short_name: 'Monitor Promos',
              description: 'Monitoramento inteligente de promoções e cupons do Telegram',
              lang: 'pt-BR',
              start_url: '/',
              scope: '/',
              display: 'standalone',
              orientation: 'any',
              theme_color: '#0f172a',
              background_color: '#0f172a',
              icons: [
                {
                  src: 'pwa-64x64.png',
                  sizes: '64x64',
                  type: 'image/png',
                },
                {
                  src: 'pwa-192x192.png',
                  sizes: '192x192',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: 'pwa-512x512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: 'maskable-icon-512x512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'maskable',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
              cleanupOutdatedCaches: true,
              navigateFallback: '/index.html',
              navigateFallbackDenylist: [/^\/api\//],
              runtimeCaching: [
                {
                  urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/api/'),
                  handler: 'NetworkOnly',
                },
              ],
            },
            devOptions: {
              enabled: false,
            },
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      ...(process.env.VITEST
        ? {
            'virtual:pwa-register/react': path.resolve(
              import.meta.dirname,
              './tests/mocks/pwaRegisterReact.ts',
            ),
          }
        : {}),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})
