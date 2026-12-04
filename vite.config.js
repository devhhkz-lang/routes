import catalog from './api/catalog.js'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'catalog-api',
      configureServer(server) { server.middlewares.use('/api/catalog', catalog) },
      configurePreviewServer(server) { server.middlewares.use('/api/catalog', catalog) },
    },
    VitePWA({
      // injectManifest собирает наш src/sw.js и вставляет в него список ресурсов из globPatterns.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      devOptions: { enabled: true, type: 'module' },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
      },
      manifest: {
        name: 'ГТА 6',
        short_name: 'ГТА 6',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#14101e',
        background_color: '#14101e',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})