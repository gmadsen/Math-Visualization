// ABOUTME: Playwright config for the app's browser tests: one Chromium, one worker, run against the static build
// ABOUTME: (app/dist) through server/front.mjs; each spec starts and stops its own front and service.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 90_000,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
});
