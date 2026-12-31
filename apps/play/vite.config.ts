import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { licences } from '../../tools/lib/licences.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/**
 * Two builds from the same code: the website, which can be installed from the browser, and
 * the files inside the Windows, macOS, Linux and tablet apps (see vite.packaged.config.ts).
 */
export const playConfig = (packaged: boolean) => defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, here, 'VITE_');
  const contentOrigin = env.VITE_CONTENT_URL ? new URL(env.VITE_CONTENT_URL).origin : '';
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' data: blob: ${contentOrigin}`,
    `media-src 'self' data: blob: ${contentOrigin}`,
    `connect-src 'self' data: blob: ${contentOrigin}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  return {
    root: here,
    // Relative addresses, so the same files work on any web address, inside Tauri and inside Capacitor.
    base: './',
    define: {
      __APP_VERSION__: JSON.stringify(version),
      'import.meta.env.VITE_PACKAGED': JSON.stringify(packaged),
      'import.meta.env.VITE_APP_UPDATES': JSON.stringify(Boolean(process.env.ZERO1_UPDATE_URL)),
    },
    plugins: [
      react(),
      tailwindcss(),
      licences(['@fontsource-variable/fredoka', '@fontsource-variable/nunito', '@fontsource-variable/cairo', '@fontsource/fredoka', '@fontsource/baloo-bhaijaan-2', '@fontsource/opendyslexic']),
      {
        name: 'zero1-security-policy',
        transformIndexHtml: (html) =>
          command === 'build' && !packaged
            ? html.replace('<meta name="referrer"', `<meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="referrer"`)
            : html,
      },
      VitePWA({
        disable: packaged,
        // People decide when to restart into a new version; a child is never interrupted.
        registerType: 'prompt',
        injectRegister: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,woff2,png,svg,json,webp,txt}', 'starter/files/*'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          // Starter files are named by their content, so they never need a revision.
          dontCacheBustURLsMatching: /\/files\/[a-f0-9]{64}|assets\/.+-[\w-]{8}\./,
        },
        manifest: {
          id: '/zero1-play',
          name: 'Zero1 Play',
          short_name: 'Zero1 Play',
          description: 'Little minds. Big discoveries.',
          start_url: './',
          scope: './',
          display: 'standalone',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'any',
          background_color: '#BDE6FF',
          theme_color: '#BDE6FF',
          categories: ['education', 'kids'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          // Double-clicking an activity file opens it in the installed app.
          file_handlers: [
            {
              action: './',
              accept: {
                'application/vnd.zero1.activity+zip': ['.zero1'],
                'application/vnd.zero1.pack+zip': ['.zero1pack'],
              },
            },
          ],
          launch_handler: { client_mode: 'focus-existing' },
        },
      }),
    ],
    server: { port: 5173, strictPort: true, fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
    preview: { port: 4173, strictPort: true },
    build: {
      outDir: packaged ? 'dist-app' : 'dist',
      target: ['es2022', 'chrome114', 'safari17'],
      chunkSizeWarningLimit: 900,
      // Small fonts would become a part of the style sheet, where the security policy blocks them.
      assetsInlineLimit: (path) => (path.endsWith('.woff2') ? false : undefined),
    },
  };
});

export default playConfig(false);
