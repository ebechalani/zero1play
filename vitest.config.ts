import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['packages/**/*.test.{ts,tsx}', 'apps/**/*.test.{ts,tsx}', 'services/**/*.test.ts', 'supabase/tests/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
    // Component tests opt in with a `@vitest-environment happy-dom` comment.
    testTimeout: 15_000,
    maxWorkers: 3,
  },
});
