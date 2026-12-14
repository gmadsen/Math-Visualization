// ABOUTME: Vitest config for the app's unit and component tests: jsdom environment, no browser.
// ABOUTME: Browser tests live in tests/browser and run under Playwright instead.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
  },
});
