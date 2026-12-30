import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { licences } from '../../tools/lib/licences.ts';
import { phrases } from '../../tools/lib/phrases.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, here, 'VITE_');
  const supabase = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).origin : '';
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' data: blob: ${supabase}`,
    `media-src 'self' data: blob: ${supabase}`,
    `connect-src 'self' data: blob: ${supabase}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');
  // In demo mode the local content server answers below /api and /content of the
  // same address, so its session cookie is never sent across sites.
  const contentServer = `http://127.0.0.1:${process.env.ZERO1_PORT ?? 4010}`;
  const proxy = { '/api': contentServer, '/content': contentServer };

  return {
    root: here,
    base: './',
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [
      react(),
      tailwindcss(),
      phrases(),
      licences(['@fontsource-variable/fredoka', '@fontsource-variable/nunito', '@fontsource-variable/cairo', '@fontsource/fredoka', '@fontsource/baloo-bhaijaan-2', '@fontsource/opendyslexic']),
      {
        name: 'zero1-security-policy',
        transformIndexHtml: (html) =>
          command === 'build' ? html.replace('<meta name="referrer"', `<meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="referrer"`) : html,
      },
    ],
    server: { port: 5174, strictPort: true, proxy, fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
    preview: { port: 4174, strictPort: true, proxy },
    build: {
      outDir: 'dist',
      target: ['es2022', 'chrome114', 'safari17'],
      chunkSizeWarningLimit: 1200,
      // Small fonts would become a part of the style sheet, where the security policy blocks them.
      assetsInlineLimit: (path) => (path.endsWith('.woff2') ? false : undefined),
    },
  };
});
