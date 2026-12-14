import { defineConfig } from 'vitest/config';

/**
 * Essais de bout en bout de l'application construite (L03.04a), pilotée
 * par Playwright (décision 4 du 2026-12-14). Hors de `pnpm run check` :
 * lancés par `pnpm --filter @roman-studio/desktop run e2e`.
 */
export default defineConfig({
  test: {
    name: 'desktop-e2e',
    environment: 'node',
    include: ['e2e/**/*.e2e.ts'],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
