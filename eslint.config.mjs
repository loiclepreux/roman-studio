import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    name: 'roman-studio/ignores',
    ignores: [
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

      // Cache
      '**/.cache/**',
      '**/.turbo/**',
      '**/.vite/**',

      // Generated files
      '**/*.tsbuildinfo',
      '**/*.min.js',

      // Personal data
      'data/**',
      'exports/**',
      'imports/**',
      '**/user-data/**',
      '**/backups/**',
      '**/manuscripts/**',
      '**/private/**',

      // Secrets
      '**/secrets/**',
      '**/credentials/**',

      // Logs and temporary files
      '**/logs/**',
      '**/tmp/**',
      '**/temp/**',
    ],
  },

  js.configs.recommended,

  ...tseslint.configs.strict,

  {
    name: 'roman-studio/javascript',
    files: ['**/*.{js,mjs,cjs}'],
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-debugger': 'error',
      'no-console': 'warn',
    },
  },

  {
    name: 'roman-studio/typescript',
    files: ['**/*.{ts,tsx,mts,cts}'],
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-debugger': 'error',
      'no-console': 'warn',

      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },

  {
    name: 'roman-studio/node-tooling',
    files: ['*.config.{js,mjs,cjs,ts,mts,cts}', 'scripts/**/*.{js,mjs,cjs,ts,mts,cts}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
    },
  },

  eslintConfigPrettier,
];
