import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { bundledDemos } from './bundled.ts';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  // Library artwork built by packages/content is available under /art/...
  publicDir: fileURLToPath(new URL('../../packages/content/build', import.meta.url)),
  plugins: [react(), tailwindcss(), bundledDemos()],
  // Known up front, so the server never has to re-bundle while somebody takes a screenshot.
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'motion/react', 'zustand', 'zod', 'idb', 'fflate', 'pixi.js', 'react-router', 'lottie-web/build/player/lottie_light'],
  },
  // No live reload: several people edit at once and pages must hold still.
  server: { port: 5199, strictPort: true, hmr: false, fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
});
