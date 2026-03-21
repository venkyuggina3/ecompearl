import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg'],
            manifest: {
                name: 'Raja Pearl – Premium Jewelry Store',
                short_name: 'Raja Pearl',
                description: 'Shop premium pearls, designer sets, 1 gram gold jewelry & fancy collections.',
                theme_color: '#1A1A2E',
                background_color: '#FAF9F6',
                display: 'standalone',
                start_url: '/',
                // Use only icons that actually exist in /public
                icons: [
                    { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
                // Always use network for navigation (HTML) requests so stale SW
                // cache never returns the old index.html for CSS/JS assets
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/assets\//],
                // Bump this version to force all clients to invalidate old SW caches
                additionalManifestEntries: [{ url: 'version', revision: 'v2' }],
                runtimeCaching: [
                    {
                        urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
                        handler: 'NetworkFirst',
                        options: { cacheName: 'firestore-cache' },
                    },
                ],
            },
        }),
    ],
});
