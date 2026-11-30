import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';

// `vite build --mode demo` produces ONE self-contained HTML file that runs the same API in the browser (no backend needed).
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    plugins: [react(), ...(demo ? [viteSingleFile()] : [VitePWA({
      registerType: 'autoUpdate', includeAssets: ['icon.svg'],
      manifest: { name: 'HAATOS — Smart Haat and Cultural Market Management System', short_name: 'HAATOS', description: 'Traditional Markets. Smarter Management. Stronger Communities.', theme_color: '#24483B', background_color: '#F5F0E6', display: 'standalone', start_url: '/', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }] },
      workbox: { navigateFallbackDenylist: [/^\/api/], globPatterns: ['**/*.{js,css,html,svg}'] },
    })])],
    resolve: { alias: { '@': path.resolve(__dirname, 'src'), '@shared': path.resolve(__dirname, '../shared'), '@server': path.resolve(__dirname, '../server/src') } },
    define: { __DEMO__: JSON.stringify(demo) },
    server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
    build: { chunkSizeWarningLimit: 1500, target: 'es2020' },
  };
});
