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
    files: [
      '*.config.{js,mjs,cjs,ts,mts,cts}',
      'scripts/**/*.{js,mjs,cjs,ts,mts,cts}',
      'apps/*/scripts/**/*.{js,mjs,cjs,ts,mts,cts}',
    ],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
    },
  },

  {
    // Frontières d'import (décision du 2026-12-13, L03.02 ; REQ-FUN-009.02,
    // 011.02) : ni le noyau ni les contrats partagés ne dépendent de
    // l'interface ou d'Electron ; les contrats partagés ne dépendent pas de
    // Node.js (REQ-FUN-007.03).
    name: 'roman-studio/boundaries-core',
    files: ['packages/core/src/**/*.ts', 'packages/database/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "Le noyau ne dépend ni de l'interface ni d'Electron.",
            },
          ],
        },
      ],
    },
  },

  {
    // Domaine de l'atelier d'écriture, manuscrits (L04.01b ; REQ-FUN-011.01, 011.02) : ni
    // interface, ni Electron, ni stockage. SQLite est un adaptateur de
    // packages/database, branché par l'application.
    name: 'roman-studio/boundaries-writing',
    files: ['packages/writing/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "Le domaine ne dépend ni de l'interface ni d'Electron.",
            },
            {
              group: ['node:sqlite', '@roman-studio/database'],
              message:
                'Le domaine ne dépend pas du stockage : il passe par le port ManuscriptStore.',
            },
          ],
        },
      ],
    },
  },

  {
    name: 'roman-studio/boundaries-shared',
    files: ['packages/shared/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "Les contrats partagés ne dépendent ni de l'interface ni d'Electron.",
            },
            {
              group: ['node:*'],
              message: 'Les contrats partagés ne dépendent pas de Node.js.',
            },
          ],
        },
      ],
    },
  },

  {
    // Design system (L05.01) : composants d'interface purs. Ni Node.js, ni
    // Electron, ni noyau, ni stockage, ni domaine.
    name: 'roman-studio/boundaries-ui',
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', 'electron', 'electron/*'],
              message: "Le design system n'a accès ni à Node.js ni à Electron.",
            },
            {
              group: [
                '@roman-studio/core',
                '@roman-studio/database',
                '@roman-studio/writing',
                '@roman-studio/shared',
              ],
              message: 'Le design system ne dépend que de React et de Radix.',
            },
          ],
        },
      ],
    },
  },

  {
    // Importation Word (L07.01 ; REQ-FUN-031) : analyse en mémoire, prévue
    // pour le worker isolé. Ni Electron, ni réseau, ni disque, ni processus ;
    // ni noyau, ni stockage, ni domaine.
    name: 'roman-studio/boundaries-import',
    files: ['packages/import/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*'],
              message: "L'importation n'a pas accès à Electron.",
            },
            {
              group: [
                'node:fs',
                'node:fs/*',
                'node:net',
                'node:http',
                'node:https',
                'node:http2',
                'node:tls',
                'node:dns',
                'node:dgram',
                'node:child_process',
                'node:worker_threads',
              ],
              message: "L'analyse est faite en mémoire : ni disque, ni réseau, ni processus.",
            },
            {
              group: ['@roman-studio/core', '@roman-studio/database', '@roman-studio/writing'],
              message: "L'importation ne dépend ni du noyau, ni du stockage, ni du domaine.",
            },
          ],
        },
      ],
    },
  },

  {
    // Sauvegardes (L08.03 ; REQ-FUN-073) : moteur Node.js, branché par
    // l'application. Ni interface, ni Electron.
    name: 'roman-studio/boundaries-backup',
    files: ['packages/backup/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "Les sauvegardes ne dépendent ni de l'interface ni d'Electron.",
            },
          ],
        },
      ],
    },
  },

  {
    // Exportation (L09.01 ; REQ-FUN-064) : moteur Node.js, branché par
    // l'application. Ni interface, ni Electron.
    name: 'roman-studio/boundaries-export',
    files: ['packages/export/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "L'exportation ne dépend ni de l'interface ni d'Electron.",
            },
          ],
        },
      ],
    },
  },

  {
    // Génération du document (L09.01) et relecture du PDF (L09.02) : code
    // des workers isolés « export » et « pdfcheck ».
    // Ni disque, ni réseau, ni processus : tout se fait en mémoire.
    name: 'roman-studio/boundaries-export-worker',
    files: [
      'packages/export/src/build.ts',
      'packages/export/src/plan.ts',
      'packages/export/src/images.ts',
      'packages/export/src/config.ts',
      'packages/export/src/errors.ts',
      // PDF (L09.02) : document HTML, texte attendu et relecture par pdf.js.
      'packages/export/src/pdf/html.ts',
      'packages/export/src/pdf/layout.ts',
      'packages/export/src/pdf/expected.ts',
      'packages/export/src/pdf/check.ts',
      'packages/export/src/pdf/polyfill.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['electron', 'electron/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: "L'exportation ne dépend ni de l'interface ni d'Electron.",
            },
            {
              group: [
                'node:fs',
                'node:fs/*',
                'node:net',
                'node:http',
                'node:https',
                'node:http2',
                'node:tls',
                'node:dns',
                'node:dgram',
                'node:child_process',
                'node:worker_threads',
              ],
              message: 'La génération est faite en mémoire : ni disque, ni réseau, ni processus.',
            },
          ],
        },
      ],
    },
  },

  {
    // Éditeur de scène (L06.02 ; REQ-FUN-029) : Tiptap, React, design
    // system et contrats RS-DOC. Ni Node.js, ni Electron, ni noyau, ni
    // stockage, ni domaine : il ne fait que convertir et afficher.
    name: 'roman-studio/boundaries-editor',
    files: ['packages/editor/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', 'electron', 'electron/*'],
              message: "L'éditeur n'a accès ni à Node.js ni à Electron.",
            },
            {
              group: ['@roman-studio/core', '@roman-studio/database', '@roman-studio/writing'],
              message: "L'éditeur ne dépend ni du noyau, ni du stockage, ni du domaine.",
            },
          ],
        },
      ],
    },
  },

  {
    // Fenêtre de l'application (L03.04a ; REQ-FUN-007.01, 007.03) : ni
    // Node.js, ni Electron, ni noyau, ni base. Seuls les contrats partagés.
    name: 'roman-studio/boundaries-renderer',
    files: ['apps/desktop/src/renderer/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', 'electron', 'electron/*'],
              message: "La fenêtre n'a accès ni à Node.js ni à Electron.",
            },
            {
              group: ['@roman-studio/core', '@roman-studio/database', '@roman-studio/writing'],
              message: 'La fenêtre passe par le preload, jamais directement par le noyau.',
            },
          ],
        },
      ],
    },
  },

  eslintConfigPrettier,
];
