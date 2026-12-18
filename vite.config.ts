
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    // React application lives at /app/
    base: '/app/',

    plugins: [
      react(),
      tailwindcss(),

      VitePWA({
        registerType: 'autoUpdate',

        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],

        manifest: {
          name: 'MotionPlay',
          short_name: 'MotionPlay',
          description:
            'Move. Play. Challenge. Turn body movement into interactive games and guided Academy practice.',

          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',

          // Keep PWA contained within the React application
          id: '/app/',
          scope: '/app/',
          start_url: '/app/',

          icons: [
            {
              src: 'pwa-192x192.png',
              purpose: 'any',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              purpose: 'any',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },

        workbox: {
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,woff2}',
          ],

          // Cache optional engines when first used
          runtimeCaching: [
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin &&
                /^\/app\/assets\/(AvatarLabView|pose-detection|dist-).*\.js$/.test(
                  url.pathname
                ),

              handler: 'CacheFirst',

              options: {
                cacheName: 'mp-engines-v1',

                expiration: {
                  maxEntries: 14,
                  maxAgeSeconds: 2592000,
                },
              },
            },
          ],

          globIgnores: [
            '**/assets/AvatarLabView-*.js',
            '**/assets/pose-detection*.js',
            '**/assets/dist-*.js',

            '**/assets/aistudio/*.{html,js,css,md,txt,xml}',
            '**/assets/aistudio/EC43A5AB-*',
          ],

          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        },

        devOptions: {
          enabled: true,
        },
      }),

      // Preserve unbundled source assets
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',

        closeBundle(error?: Error): void {
          if (error) {
            return;
          }

          const appDir = path.resolve(import.meta.dirname, 'app');
          const srcAssets = path.resolve(
            import.meta.dirname,
            'src/assets'
          );

          const appAssets = path.resolve(
            appDir,
            'src/assets'
          );

          if (
            fs.existsSync(appDir) &&
            fs.existsSync(srcAssets)
          ) {
            fs.cpSync(srcAssets, appAssets, {
              recursive: true,
              force: true,
            });
          }
        },
      },
    ],

    // Pre-bundle React dependencies
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
      ],
    },

    resolve: {
      dedupe: ['react', 'react-dom'],

      alias: {
        '@': path.resolve(import.meta.dirname, '.'),

        '@mediapipe/pose': path.resolve(
          import.meta.dirname,
          'src/lib/mediapipePoseShim.ts'
        ),
      },
    },

    // Development server
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',

      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {},
    },

    // Build directly into the Jekyll website
    build: {
      outDir: 'app',
      emptyOutDir: true,
      manifest: true,
    },
  };
});
