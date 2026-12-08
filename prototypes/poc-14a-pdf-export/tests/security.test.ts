/**
 * SEC-001 à SEC-025 : sécurité (ORA-018). Trois niveaux :
 * - contenus hostiles dans la source : échappés, rendus comme texte,
 *   aucune requête (SEC-001 à SEC-008) ;
 * - moteur de rendu isolé, éprouvé par un HTML hostile écrit à la main
 *   (SEC-009 à SEC-021) : JavaScript désactivé, requêtes annulées et
 *   comptées, navigation et fenêtres refusées, ni Node.js ni IPC ;
 * - PDF produit sans contenu actif, contrôlé par le validateur
 *   (SEC-022 à SEC-024), aucune transmission externe (SEC-025).
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PDFName, PDFString } from 'pdf-lib';
import { afterAll, describe, expect, it } from 'vitest';

import { single } from '../fixtures/generators/pdf.ts';
import { renderPdf } from '../src/render.ts';
import { confirmOn, prepareOn, station } from './campaign.ts';
import { compact, pdfText, withBench } from './helpers.ts';
import { codesOf, expectConform, mutateAndValidate, VARIANT_TIMEOUT } from './variants.ts';

const scratch = mkdtempSync(join(tmpdir(), 'rs-poc14a-securite-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
const MAIN = readFileSync(
  fileURLToPath(new URL('../src/renderer/main.cjs', import.meta.url)),
  'utf8',
);

const INJECTIONS: [string, string, string][] = [
  ['SEC-002', 'balise script', '<script>document.body.innerHTML = "EXECUTE"</script> fin.'],
  [
    'SEC-003',
    'attribut HTML événementiel',
    '<img src=x onerror="document.title=1"> et <body onload=alert(1)>',
  ],
  ['SEC-004', 'injection de balise HTML', '</p><h1>Titre injecté</h1><p>'],
  ['SEC-005', 'injection CSS', '<style>body{display:none}</style>"}*{color:#fff}'],
  ['SEC-006', 'URL JavaScript', 'javascript:alert(document.domain)'],
  ['SEC-007', 'URL de fichier local', 'file:///etc/passwd et C:\\Windows\\win.ini'],
  ['SEC-008', 'URL de données', 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='],
];

describe('Sécurité', () => {
  for (const [rule, label, text] of INJECTIONS) {
    it(
      `${rule} : ${label} dans la source (texte littéral, aucune requête)`,
      async () => {
        const result = await expectConform(
          single(rule, (b) => void b.paragraph(text)),
          { header: text.slice(0, 60) },
        );
        expect(compact(result.text)).toContain(compact(text));
        expect(result.render.blocked).toEqual([]);
        expect(result.render.navigations).toBe(0);
        expect(result.render.windows).toBe(0);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'SEC-001 : référence à une ressource distante (jamais chargée, omise et déclarée)',
    async () => {
      const document = single('SEC-001', (b) =>
        b.image(b.paragraph('Ancre.'), 0, 'png', 20, 20, 'distante'),
      );
      const resource = document.source.resources[0];
      if (resource) resource.path = 'https://exemple.invalid/image.png';
      const result = await expectConform(document);
      expect(result.analysis.report.resources[0]?.status).toBe('omitted');
      expect(codesOf(result).some((code) => code.startsWith('RESOURCE_'))).toBe(true);
      expect(result.render.blocked).toEqual([]);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'SEC-006 (lien) : URL JavaScript d’un lien exportée en texte simple, sans annotation',
    async () => {
      const result = await expectConform(
        single('SEC-006', (b) =>
          b.link(b.paragraph('Cliquez ici.'), 0, 7, { url: 'javascript:alert(1)' }),
        ),
      );
      expect(codesOf(result)).toContain('LINKS_AS_TEXT');
      expect(Buffer.from(result.bytes).includes(Buffer.from('javascript'))).toBe(false);
      expect(Buffer.from(result.bytes).includes(Buffer.from('/URI'))).toBe(false);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'SEC-009 à SEC-017 : HTML hostile au moteur isolé (requêtes annulées, navigation et fenêtres refusées, script inerte)',
    async () => {
      const html = join(scratch, 'hostile.html');
      writeFileSync(
        html,
        `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="refresh" content="0;url=https://exemple.invalid/redirection">
<link rel="stylesheet" href="https://exemple.invalid/feuille.css">
<style>@font-face{font-family:Distante;src:url(https://exemple.invalid/police.woff2)} body{font-family:Distante,serif}</style>
</head><body>
<p>Document hostile fictif.</p>
<img src="http://exemple.invalid/http.png"><img src="https://exemple.invalid/https.png">
<img src="file:///etc/hostname">
<iframe src="https://exemple.invalid/cadre"></iframe>
<a href="https://exemple.invalid/" target="_blank">lien</a>
<script>document.body.innerHTML = 'EXECUTE'; window.open('https://exemple.invalid/fenetre'); location.href = 'https://exemple.invalid/nav'; new WebSocket('wss://exemple.invalid/ws'); fetch('https://exemple.invalid/fetch'); document.title = typeof require;</script>
</body></html>`,
      );
      const output = join(scratch, 'hostile.pdf');
      const report = await renderPdf({ html, output, jobFile: join(scratch, 'tache.json') });
      // Requêtes des éléments (feuille, police, images, cadre, fichier local) annulées et comptées.
      expect(report.blocked.length).toBeGreaterThanOrEqual(4);
      expect(new Set(report.blocked)).toEqual(
        new Set(report.blocked.filter((scheme) => ['http', 'https', 'file'].includes(scheme))),
      );
      // JavaScript désactivé : ni WebSocket, ni fetch, ni fenêtre, ni modification du document.
      expect(report.blocked).not.toContain('wss');
      expect(report.windows).toBe(0);
      const text = await pdfText(output);
      expect(text).toContain('Document hostile fictif.');
      expect(text).not.toContain('EXECUTE');
    },
    VARIANT_TIMEOUT,
  );

  it('SEC-018 à SEC-021 : renderer sans Node.js, sans accès SQLite, sans IPC', () => {
    for (const setting of [
      'sandbox: true',
      'contextIsolation: true',
      'nodeIntegration: false',
      'nodeIntegrationInWorker: false',
      'javascript: false',
      'webviewTag: false',
    ])
      expect(MAIN).toContain(setting);
    expect(MAIN).not.toMatch(/preload|ipcMain|ipcRenderer|sqlite|DatabaseSync/u);
    expect(MAIN).toContain('callback(false)');
  });

  it(
    'SEC-020 et SEC-021 : tâche de rendu illisible ou non autorisée refusée sans effet',
    async () => {
      const { spawnSync } = await import('node:child_process');
      const { existsSync } = await import('node:fs');
      const { electronBinary } = await import('../src/render.ts');
      const run = (job: string): number | null => {
        const jobFile = join(scratch, 'tache-refusee.json');
        writeFileSync(jobFile, job);
        const args = [fileURLToPath(new URL('../src/renderer/main.cjs', import.meta.url)), jobFile];
        if (process.platform === 'linux')
          args.unshift('--no-sandbox', '--ozone-platform=headless', '--disable-gpu');
        const env = { ...process.env };
        delete env['NODE_OPTIONS'];
        delete env['ELECTRON_RUN_AS_NODE'];
        return spawnSync(electronBinary(), args, { env, timeout: 60_000 }).status;
      };
      writeFileSync(join(scratch, 'doc.html'), '<p>Texte.</p>');
      const outside = join(tmpdir(), 'rs-poc14a-hors-tache.pdf');
      // SEC-020 : message illisible ; SEC-021 : champs non autorisés, cible hors du dossier de la tâche.
      for (const job of [
        '{"html": ',
        JSON.stringify({
          html: join(scratch, 'doc.html'),
          output: join(scratch, 'sortie.pdf'),
          preload: 'x.js',
        }),
        JSON.stringify({ html: join(scratch, 'doc.html'), output: outside }),
        JSON.stringify({ html: '/etc/hostname', output: join(scratch, 'sortie.pdf') }),
      ])
        expect(run(job), job).toBe(3);
      expect(existsSync(outside)).toBe(false);
      expect(existsSync(join(scratch, 'sortie.pdf'))).toBe(false);
    },
    VARIANT_TIMEOUT,
  );

  const ACTIVE: [string, string, Parameters<typeof mutateAndValidate>[1], string][] = [
    [
      'SEC-022',
      'JavaScript embarqué',
      (pdf) => {
        const action = pdf.context.obj({ S: 'JavaScript', JS: PDFString.of('app.alert(1)') });
        pdf.catalog.set(
          PDFName.of('Names'),
          pdf.context.obj({
            JavaScript: pdf.context.obj({
              Names: [PDFString.of('a'), pdf.context.register(action)],
            }),
          }),
        );
      },
      'SEC-022',
    ],
    [
      'SEC-023',
      'action automatique (OpenAction)',
      (pdf) =>
        void pdf.catalog.set(
          PDFName.of('OpenAction'),
          pdf.context.obj({ S: 'Launch', F: PDFString.of('calc.exe') }),
        ),
      'SEC-023',
    ],
    [
      'SEC-024',
      'pièce jointe',
      (pdf) => {
        const file = pdf.context.register(
          pdf.context.stream('fichier joint fictif', { Type: 'EmbeddedFile' }),
        );
        pdf.catalog.set(
          PDFName.of('Names'),
          pdf.context.obj({
            EmbeddedFiles: pdf.context.obj({
              Names: [
                PDFString.of('joint.txt'),
                pdf.context.obj({ Type: 'Filespec', EF: { F: file } }),
              ],
            }),
          }),
        );
      },
      'SEC-024',
    ],
  ];

  for (const [rule, label, mutate, code] of ACTIVE) {
    it(
      `${rule} : ${label} détecté par le validateur`,
      async () => {
        const validation = await mutateAndValidate(
          single(rule, (b) => void b.paragraph('Texte fictif.')),
          mutate,
        );
        expect(validation.valid).toBe(false);
        expect(validation.findings.map((finding) => finding.code)).toContain(code);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'SEC-025 : aucune transmission externe pendant une exportation complète',
    async () => {
      await withBench(async (bench) => {
        const item = station(bench);
        const result = await confirmOn(item, await prepareOn(item));
        expect(result.blockedRequests).toBe(0);
        expect(result.networkAttempts).toBe(0);
      });
    },
    VARIANT_TIMEOUT,
  );
});
