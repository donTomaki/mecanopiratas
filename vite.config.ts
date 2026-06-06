import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // En GitHub Pages la app vive bajo /mecanopiratas/ (lo fija el workflow)
  base: process.env.DEPLOY_BASE ?? './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'MecanoPiratas',
        short_name: 'MecanoPiratas',
        description: 'Aprende mecanografía con una aventura pirata',
        lang: 'es',
        display: 'standalone',
        theme_color: '#ffb300',
        background_color: '#74c2e3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
