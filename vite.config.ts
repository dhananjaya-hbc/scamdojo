/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Set by the GitHub Pages workflow:
//   BASE_PATH  the sub-path the site is served from, e.g. "/scamdojo/"
//   SITE_URL   the full public address, e.g. "https://owner.github.io/scamdojo/"
const base = process.env.BASE_PATH ?? '/';
const siteUrl = process.env.SITE_URL ?? '';

/** Social previews need absolute image URLs; fall back to the base path locally. */
function siteUrlPlugin(): Plugin {
  return {
    name: 'scamdojo-site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl || base),
  };
}

export default defineConfig({
  base,
  plugins: [react(), siteUrlPlugin()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    passWithNoTests: true,
    // Above the 5 s findBy wait in src/test-setup.ts, so a slow wait reports
    // the missing element rather than a bare test timeout.
    testTimeout: 15_000,
  },
});
