import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'roman-studio',

    environment: 'node',

    // node:sqlite est stable dans son usage ici ; l'avertissement
    // « experimental » de Node.js masquait les résultats des tests.
    execArgv: ['--disable-warning=ExperimentalWarning'],

    globals: false,

    include: [
      'apps/**/*.{test,spec}.{ts,tsx}',
      'packages/**/*.{test,spec}.{ts,tsx}',
      'modules/**/*.{test,spec}.{ts,tsx}',
      'prototypes/**/*.{test,spec}.{ts,tsx}',
      'tests/**/*.{test,spec}.{ts,tsx}',
    ],

    exclude: [
      // Dependencies
      '**/node_modules/**',
      '**/.pnpm-store/**',

      // Build and distribution
      '**/dist/**',
      '**/dist-electron/**',
      '**/build/**',
      '**/out/**',
      '**/release/**',

      // Tests and coverage
      '**/coverage/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/playwright/.cache/**',
      '**/e2e/**',

      // Git and cache
      '**/.git/**',
      '**/.cache/**',
      '**/.turbo/**',
      '**/.vite/**',

      // Personal data
      'data/**',
      'exports/**',
      'imports/**',
      '**/user-data/**',
      '**/manuscripts/**',
      '**/backups/**',
      '**/private/**',

      // Secrets
      '**/secrets/**',
      '**/credentials/**',

      // Logs and temporary files
      '**/logs/**',
      '**/tmp/**',
      '**/temp/**',
    ],

    clearMocks: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,

    isolate: true,

    // Campagnes répétées (10 × N) : sur Windows, avec les fichiers exécutés
    // en parallèle, 10 s ne suffisent pas toujours (essais du 2026-12-08).
    testTimeout: 120_000,
    hookTimeout: 10000,

    passWithNoTests: false,

    reporters: ['default'],

    coverage: {
      provider: 'v8',

      enabled: false,

      reportsDirectory: './coverage',

      reporter: ['text', 'html', 'json', 'lcov'],

      clean: true,

      include: [
        'apps/**/src/**/*.{ts,tsx}',
        'packages/**/src/**/*.{ts,tsx}',
        'modules/**/src/**/*.{ts,tsx}',
      ],

      exclude: [
        '**/*.d.ts',
        '**/*.{test,spec}.{ts,tsx}',
        '**/__tests__/**',
        '**/__mocks__/**',
        '**/__fixtures__/**',
        '**/*.config.{ts,tsx,js,mjs,cjs}',
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '**/user-data/**',
        '**/manuscripts/**',
        '**/backups/**',
        '**/private/**',
        '**/secrets/**',
        '**/credentials/**',
      ],
    },
  },
});
