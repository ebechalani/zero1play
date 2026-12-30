import { defineConfig } from '@playwright/test';
import { RESULTS } from './tests/e2e/places.ts';

// The tests use the Chrome that is installed on this computer, so nothing is downloaded.
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/build.ts',
  outputDir: RESULTS,
  // One "internet" with fixed addresses, so one test after the other. E2E_LANE=1 is another one beside it.
  workers: 1,
  timeout: 5 * 60_000,
  expect: { timeout: 30_000 },
  reporter: [['list', { printSteps: true }]],
});
