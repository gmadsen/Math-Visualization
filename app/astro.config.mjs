// ABOUTME: Astro config for the site's topic pages and stories: fully static output, flat .html files, React islands,
// ABOUTME: relative asset URLs after build, no dev toolbar. Telemetry is off via ASTRO_TELEMETRY_DISABLED in npm scripts.
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import relativeAssets from './src/integrations/relative-assets.mjs';

export default defineConfig({
  output: 'static',
  // category-theory.html rather than category-theory/index.html: the same
  // URLs as today's site, and every topic page at the root keeps relative links
  // (./css/…, ./js/…) identical to the legacy markup inside the content JSON.
  build: { format: 'file' },
  integrations: [react(), relativeAssets()],
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: Number(process.env.MV_DEV_PORT || 48733) },
  vite: {
    // The page reads ../content, ../concepts, ../quizzes and the repo's
    // scripts/lib at build time.
    server: { fs: { allow: ['..'] } },
  },
});
