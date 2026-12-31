import { defineConfig } from '@playwright/test';

// Tries out the installers. .github/workflows/apps.yml starts this on a fresh computer for every system.
export default defineConfig({
  timeout: 12 * 60_000,
  // These computers are slow, and one of them only imitates a tablet.
  expect: { timeout: 60_000 },
  reporter: [['list', { printSteps: true }]],
});
