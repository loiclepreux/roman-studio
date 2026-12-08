/**
 * Sécurité côté source (SEC-014 à SEC-016, SEC-021 à SEC-025) et
 * confidentialité (CONF-001 à CONF-015).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { png } from '../../poc-01a-docx-import/fixtures/generators/media.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { NativeBuilder, type NativeDocument } from '../fixtures/generators/native.ts';
import { transmissibleEvidence } from '../src/evidence.ts';
import { confirmExport, prepareExport } from '../src/service.ts';
import { installNative, produce, withBench, type Bench } from './helpers.ts';
import { explode } from './tamper.ts';

const fs = new NodeFileSystem();
const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex');

async function allParts(path: string): Promise<string> {
  return (await explode(path))
    .map((entry) => entry.data.toString('latin1') + entry.data.toString('utf8'))
    .join('\n');
}

function setSvg(document: NativeDocument, index: number, svg: string): void {
  const file = document.files[index];
  const resource = document.source.resources[index];
  if (!file || !resource) throw new Error('ressource attendue');
  file.bytes = Buffer.from(svg);
  resource.size = file.bytes.length;
  resource.sha256 = sha(file.bytes);
}

describe('Sécurité de la source', () => {
  it('SEC-014 : injection XML dans le texte neutralisée', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(41, 'Injection');
      builder.chapter('Injection');
      const hostile = '</w:t></w:r></w:p><w:p><w:r><w:t>injecté<![CDATA[x]]>&amp;&lt;';
      builder.paragraph(hostile);
      const document = builder.build('SEC-014');
      const produced = await produce(bench, installNative(bench, document));
      expect(produced.validation.findings).toEqual([]);
      const main = streamsOf((await analyzeDocx(produced.path, IMPORT_LIMITS)).variants.final).main;
      expect(main).toContain(hostile);
    });
  });

  it('SEC-015 : injection XML dans un attribut neutralisée', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(42, 'Attributs');
      builder.chapter('Attributs');
      const id = builder.paragraph('Figure et commentaire');
      builder.image(id, 0, 'png', 10, 10, '" onload="alert(1)" x="');
      builder.comment(id, 0, 6, 'Relecteur"><w:b/><x a="', 'commentaire');
      const linked = builder.paragraph('lien hostile ici');
      builder.link(linked, 0, 4, { url: 'https://exemple.invalid/a"b<c>' });
      const produced = await produce(bench, installNative(bench, builder.build('SEC-015')));
      expect(produced.validation.findings).toEqual([]);
      const xml = await allParts(produced.path);
      expect(xml).not.toContain('onload="alert');
      expect(xml).not.toContain('<w:b/><x a=');
    });
  });

  it('SEC-016 : caractère XML interdit (note) bloquant', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(43, 'Interdit');
      builder.chapter('Interdit');
      const id = builder.paragraph('texte');
      builder.note('footnote', id, 2, 'note\u0008interdite');
      const produced = await produce(bench, installNative(bench, builder.build('SEC-016')));
      expect(produced.analysis.report.blockingReasons).toEqual(['TEXT_FORBIDDEN_CHARACTER']);
    });
  });

  for (const [rule, svg] of [
    [
      'SEC-021',
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>',
    ],
    [
      'SEC-022',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="10" height="10"><image xlink:href="https://exemple.invalid/x.png"/></svg>',
    ],
  ] as const) {
    it(`${rule} : SVG actif refusé, jamais intégré`, async () => {
      await withBench(async (bench) => {
        const builder = new NativeBuilder(44, 'SVG');
        builder.chapter('SVG');
        const id = builder.paragraph('figure');
        builder.image(id, 0, 'svg', 10, 10, 'svg fictif');
        const document = builder.build(rule);
        setSvg(document, 0, svg);
        const produced = await produce(bench, installNative(bench, document));
        expect(produced.analysis.report.limitations.map((item) => item.code)).toContain(
          'SVG_ACTIVE_CONTENT',
        );
        expect(produced.validation.findings).toEqual([]);
        const entries = await explode(produced.path);
        expect(entries.some((entry) => entry.name.endsWith('.svg'))).toBe(false);
      });
    });
  }

  it('SEC-023 : accès hors espace autorisé refusé', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(45, 'Hors espace');
      builder.chapter('Hors espace');
      const id = builder.paragraph('figure');
      builder.image(id, 0, 'png', 10, 10, 'figure');
      const document = builder.build('SEC-023');
      const resource = document.source.resources[0];
      if (resource) resource.path = '../../ailleurs.png';
      const produced = await produce(bench, installNative(bench, document));
      expect(produced.analysis.report.limitations.map((item) => item.code)).toContain(
        'RESOURCE_OUTSIDE_WORKSPACE',
      );
    });
  });

  it('SEC-024 : tentative réseau bloquée et comptée, lien dangereux neutralisé', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(46, 'Réseau');
      builder.chapter('Réseau');
      const id = builder.paragraph('cliquer ici pour voir');
      builder.link(id, 0, 7, { url: 'https://exemple.invalid/' });
      const document = builder.build('SEC-024');
      const annex = document.source.annex as unknown as {
        links: { target: string; safe: boolean }[];
      };
      const link = annex.links[0];
      if (link) {
        link.target = 'javascript:alert(1)';
        link.safe = false;
      }
      installNative(bench, document);
      const output = join(bench.root, 'sorties');
      mkdirSync(output);
      const runtime = join(bench.root, 'runtime');
      const prepared = await prepareExport({
        fs,
        runtime,
        workspace: bench.workspace,
        allowedRoots: [output],
        source: { document: document.source },
        destination: { directory: output, name: 'reseau.docx' },
      });
      expect(prepared.report.limitations.map((item) => item.code)).toContain('LINK_UNSAFE');
      const result = await confirmExport({
        fs,
        runtime,
        workspace: bench.workspace,
        allowedRoots: [output],
        exportId: prepared.exportId,
        token: prepared.report.confirmationToken,
        fault: 'network',
      });
      expect(result.networkAttempts).toBeGreaterThan(0);
      expect(await allParts(result.path)).not.toContain('javascript:');
    });
  });

  it('SEC-025 : combinaison de structures interdites', async () => {
    await withBench(async (bench) => {
      const builder = new NativeBuilder(47, 'Combinaison');
      builder.chapter('Combinaison');
      const id = builder.paragraph('</w:t><w:t>injection et\u0001interdit');
      builder.image(id, 0, 'svg', 10, 10, '"><x');
      const document = builder.build('SEC-025');
      setSvg(
        document,
        0,
        '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" onload="x()"/>',
      );
      const resource = document.source.resources[0];
      if (resource) resource.path = resource.path.replace('assets/', '../assets/');
      const produced = await produce(bench, installNative(bench, document));
      const codes = produced.analysis.report.limitations.map((item) => item.code);
      expect(codes).toContain('TEXT_FORBIDDEN_CHARACTER');
      expect(
        codes.some(
          (code) => code === 'RESOURCE_OUTSIDE_WORKSPACE' || code === 'SVG_ACTIVE_CONTENT',
        ),
      ).toBe(true);
      expect(produced.analysis.report.exportAllowed).toBe(false);
    });
  });
});

/** PNG avec métadonnée textuelle privée (bloc tEXt). */
function pngWithText(text: string): Buffer {
  const base = png(12, 12, 3);
  const data = Buffer.from(`Author\u0000${text}`, 'latin1');
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write('tEXt', 4, 'latin1');
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)) >>> 0, 8 + data.length);
  return Buffer.concat([base.subarray(0, 33), chunk, base.subarray(33)]);
}

interface Exported {
  bench: Bench;
  document: NativeDocument;
  runtime: string;
  docx: string;
  parts: string;
  runtimeFiles: Record<string, string>;
}

const SECRETS = {
  email: 'autrice.privee@exemple.invalid',
  apiKey: 'sk-fictif-0123456789abcdef',
  password: 'motdepasse=Fictif!2026',
  note: 'NOTE-INTERNE-CONFIDENTIELLE',
  annotation: 'ANNOTATION-EXCLUE-DU-PROFIL',
  graphic: 'Photographe Secret Fictif',
  text: 'texte-sensible-fictif',
};

async function exportConfidential(
  operation: (exported: Exported) => void | Promise<void>,
): Promise<void> {
  await withBench(async (bench) => {
    const builder = new NativeBuilder(48, 'Confidentialité');
    builder.chapter('Confidentialité');
    const id = builder.paragraph(`Paragraphe ${SECRETS.text} ordinaire`);
    builder.comment(id, 0, 5, SECRETS.email, SECRETS.note);
    builder.comment(id, 0, 5, 'Relectrice', SECRETS.annotation);
    builder.image(id, 0, 'png', 12, 12, 'figure');
    const document = builder.build('CONF');
    const file = document.files[0];
    const resource = document.source.resources[0];
    if (file && resource) {
      file.bytes = pngWithText(SECRETS.graphic);
      resource.size = file.bytes.length;
      resource.sha256 = sha(file.bytes);
    }
    const annex = document.source.annex as unknown as { fields: unknown[] };
    annex.fields.push({
      type: 'HYPERLINK',
      instruction: `${SECRETS.apiKey} ${SECRETS.password}`,
      result: '',
      story: 'document',
    });
    installNative(bench, document);
    const output = join(bench.root, 'sorties');
    mkdirSync(output);
    const runtime = join(bench.root, 'runtime');
    const prepared = await prepareExport({
      fs,
      runtime,
      workspace: bench.workspace,
      allowedRoots: [output],
      source: { document: document.source },
      destination: { directory: output, name: 'confidentiel.docx' },
      profile: { comments: 'exclude' },
    });
    const result = await confirmExport({
      fs,
      runtime,
      workspace: bench.workspace,
      allowedRoots: [output],
      exportId: prepared.exportId,
      token: prepared.report.confirmationToken,
    });
    const directory = join(runtime, 'exports', prepared.exportId);
    const runtimeFiles = Object.fromEntries(
      readdirSync(directory).map((name) => [name, readFileSync(join(directory, name), 'utf8')]),
    );
    await operation({
      bench,
      document,
      runtime,
      docx: result.path,
      parts: await allParts(result.path),
      runtimeFiles,
    });
  });
}

describe('Confidentialité', () => {
  it('CONF-001 à CONF-011 : aucune information interdite dans le document', async () => {
    await exportConfidential(({ bench, document, parts }) => {
      expect(parts).not.toContain(document.source.projectId); // CONF-001
      expect(parts).not.toContain(document.source.revision.id); // CONF-002
      expect(parts).not.toContain(bench.root); // CONF-003
      const user = userInfo().username;
      if (user.length >= 4) expect(parts).not.toMatch(new RegExp(`\\b${user}\\b`, 'u')); // CONF-004
      expect(parts).not.toContain(SECRETS.email); // CONF-005
      expect(parts).not.toContain(SECRETS.apiKey); // CONF-006
      expect(parts).not.toContain(SECRETS.password); // CONF-007
      expect(parts).not.toContain(SECRETS.note); // CONF-008
      expect(parts).not.toContain(SECRETS.annotation); // CONF-009
      expect(parts).not.toMatch(/<w:(ins|del|moveFrom|moveTo)\b/u); // CONF-010
      expect(parts).not.toContain(SECRETS.graphic); // CONF-011
      expect(parts).toContain(SECRETS.text); // le texte du manuscrit, lui, est exporté
    });
  });

  it('CONF-012 / CONF-013 : rapport et journaux sans chemin, ni texte, ni diagnostic privé', async () => {
    await exportConfidential(({ bench, runtimeFiles }) => {
      for (const name of ['report.json', 'validation.json']) {
        const content = runtimeFiles[name] ?? '';
        expect(content).not.toContain(bench.root);
        expect(content).not.toContain(SECRETS.text);
        expect(content).not.toContain(SECRETS.note);
        expect(content).not.toMatch(/\bat .*\.ts:\d+/u);
      }
      expect(runtimeFiles['state.json'] ?? '').not.toContain(SECRETS.text);
    });
  });

  it('CONF-014 : preuves transmissibles réduites à des comptages et des codes', async () => {
    await exportConfidential(({ bench, document, runtimeFiles }) => {
      const report = JSON.parse(runtimeFiles['report.json'] ?? '{}') as Parameters<
        typeof transmissibleEvidence
      >[0];
      const validation = JSON.parse(runtimeFiles['validation.json'] ?? '{}') as Parameters<
        typeof transmissibleEvidence
      >[1];
      const evidence = JSON.stringify(transmissibleEvidence(report, validation, { total: 1 }));
      for (const forbidden of [
        bench.root,
        document.source.projectId,
        document.source.manuscriptId,
        document.source.revision.id,
        SECRETS.text,
        SECRETS.email,
        ...document.source.blocks.map((block) => block.id),
      ]) {
        expect(evidence).not.toContain(forbidden);
      }
    });
  });

  it('CONF-015 : aucun corpus ni document dans les fichiers suivis par Git', () => {
    let tracked: string[];
    try {
      tracked = execFileSync('git', ['ls-files', '--', '.'], {
        cwd: join(import.meta.dirname, '..'),
        encoding: 'utf8',
      })
        .split('\n')
        .filter(Boolean);
    } catch {
      return; // Git indisponible : contrôle assuré par check:sensitive
    }
    expect(
      tracked.filter(
        (file) =>
          /\.(docx?|sqlite\d?|partial|previous|db)$/iu.test(file) ||
          /fixtures\/(generated|expected|evidence)\//u.test(file),
      ),
    ).toEqual([]);
  });
});
