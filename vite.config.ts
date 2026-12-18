
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  const distDir = path.resolve(rootDir, 'dist');

  return {
    // MotionPlay React homepage is served from the website root.
    base: '/',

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

          id: '/',
          scope: '/',
          start_url: '/',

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
              purpose: 'maskable',
              type: 'image/png',
            },
          ],
        },

        workbox: {
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,woff2}',
          ],

          runtimeCaching: [
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin &&
                /^\/assets\/(AvatarLabView|pose-detection|dist-).*\.js$/.test(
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

      // Preserve unbundled source assets.
      // These are copied into the final root-level Vite build.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',

        closeBundle(error?: Error): void {
          if (error) {
            return;
          }

          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(
            distDir,
            'src/assets'
          );

          if (fs.existsSync(srcAssets)) {
            fs.mkdirSync(distAssets, {
              recursive: true,
            });

            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true,
            });
          }
        },
      },
    ],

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
        '@': path.resolve(rootDir, '.'),

        '@mediapipe/pose': path.resolve(
          rootDir,
          'src/lib/mediapipePoseShim.ts'
        ),
      },
    },

    server: {
      port: 3000,
      host: '0.0.0.0',

      hmr: process.env.DISABLE_HMR !== 'true',

      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {},
    },

    // Build the React website into dist.
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      manifest: true,
    },
  };
});
