import { existsSync, readdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NodeExportFileSystem, sha256 } from '../src/fileSystem.ts';
import { publishExport, recoverExports, type PublishInput } from '../src/publish.ts';
import { FaultyFileSystem, folders, type Folders } from './fixtures/folders.ts';

/**
 * CA-064.04 : publication sûre. Le document n'apparaît sous son nom
 * qu'une fois validé ; un fichier existant n'est remplacé qu'avec accord
 * explicite et reste intact jusqu'à la vérification du nouveau ; tout
 * échec laisse la destination comme avant, sans reste.
 */

const NEW = Buffer.from('nouveau document fictif');
const OLD = Buffer.from('ancien document fictif, à préserver');
const ID = '0123abcd-0000-4000-8000-000000000001';

let place: Folders;
let fs: FaultyFileSystem;

beforeEach(() => {
  place = folders();
  fs = new FaultyFileSystem();
});

afterEach(() => {
  place.dispose();
});

const input = (overrides: Partial<PublishInput> = {}): PublishInput => ({
  id: ID,
  destination: place.destination,
  bytes: NEW,
  replace: false,
  expectedDestination: null,
  journalDir: place.journal,
  validate: () => Promise.resolve([]),
  fs,
  ...overrides,
});

const withOld = async () => {
  writeFileSync(place.destination, OLD);
  return new NodeExportFileSystem().fingerprint(place.destination);
};

const onlyDestination = () => {
  expect(place.listing()).toEqual(['Roman fictif.docx']);
  expect(existsSync(place.journal) ? readdirSync(place.journal) : []).toEqual([]);
};

describe('Publication (CA-064.04)', () => {
  it('publie un nouveau fichier, sans reste', async () => {
    const result = await publishExport(input());

    expect(result).toEqual({ bytes: NEW.length, sha256: sha256(NEW), replaced: false });
    expect(readFileSync(place.destination)).toEqual(NEW);
    expect(place.listing()).toEqual(['Roman fictif.docx']);
    expect(await fs.readdir(place.journal)).toEqual([]);
  });

  it('valide le fichier relu du disque, sous son nom provisoire', async () => {
    const seen: string[] = [];

    await publishExport(
      input({
        validate: (bytes) => {
          seen.push(sha256(bytes), ...place.listing());
          return Promise.resolve([]);
        },
      }),
    );

    expect(seen).toEqual([sha256(NEW), 'Roman fictif.docx.0123abcd.partial']);
  });

  it('refuse de remplacer sans accord : l’ancien fichier reste', async () => {
    const before = await withOld();

    await expect(publishExport(input({ expectedDestination: before }))).rejects.toMatchObject({
      code: 'DESTINATION_EXISTS',
    });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('un fichier apparu après le choix n’est jamais écrasé', async () => {
    let appeared = false;

    await expect(
      publishExport(
        input({
          validate: () => {
            writeFileSync(place.destination, OLD);
            appeared = true;
            return Promise.resolve([]);
          },
        }),
      ),
    ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
    expect(appeared).toBe(true);
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('un fichier apparu au dernier instant n’est jamais écrasé', async () => {
    const racing = new (class extends FaultyFileSystem {
      override check(operation: Parameters<FaultyFileSystem['check']>[0], path: string) {
        if (operation === 'link' && path === place.destination) writeFileSync(path, OLD);
        super.check(operation, path);
      }
    })();

    await expect(publishExport(input({ fs: racing }))).rejects.toMatchObject({
      code: 'DESTINATION_EXISTS',
    });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('sans lien physique possible, publie quand même sans écraser', async () => {
    fs.faults.push({ operation: 'link', code: 'ENOTSUP' });

    await publishExport(input());

    expect(readFileSync(place.destination)).toEqual(NEW);
    expect(place.listing()).toEqual(['Roman fictif.docx']);
  });

  it('remplace avec accord, après vérification', async () => {
    const before = await withOld();
    const result = await publishExport(input({ replace: true, expectedDestination: before }));

    expect(result.replaced).toBe(true);
    expect(readFileSync(place.destination)).toEqual(NEW);
    onlyDestination();
  });

  it('remplace aussi sans lien physique (clé USB, dossier synchronisé)', async () => {
    const before = await withOld();
    fs.faults.push({ operation: 'link', code: 'EPERM' });

    await publishExport(input({ replace: true, expectedDestination: before }));

    expect(readFileSync(place.destination)).toEqual(NEW);
    onlyDestination();
  });

  it('sans lien physique, un échec remet l’ancien fichier en place', async () => {
    const before = await withOld();
    fs.faults.push({ operation: 'link', code: 'EPERM' });
    fs.faults.push({ operation: 'rename', match: '.partial', code: 'EIO' });

    await expect(
      publishExport(input({ replace: true, expectedDestination: before })),
    ).rejects.toMatchObject({ code: 'IO_ERROR' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('refuse si le fichier à remplacer a changé depuis le choix', async () => {
    const before = await withOld();
    writeFileSync(place.destination, Buffer.concat([OLD, Buffer.from('+')]));
    utimesSync(place.destination, new Date(), new Date(Date.now() + 5000));

    await expect(
      publishExport(input({ replace: true, expectedDestination: before })),
    ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
    onlyDestination();
  });

  it('validation refusée : rien n’est publié, l’ancien fichier reste', async () => {
    const before = await withOld();

    await expect(
      publishExport(
        input({
          replace: true,
          expectedDestination: before,
          validate: () => Promise.resolve(['TEXT_MISMATCH:3']),
        }),
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('disque plein à l’écriture : l’ancien fichier reste, aucun reste', async () => {
    const before = await withOld();
    fs.faults.push({ operation: 'write', match: '.partial', code: 'ENOSPC' });

    await expect(
      publishExport(input({ replace: true, expectedDestination: before })),
    ).rejects.toMatchObject({ code: 'NO_SPACE' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('espace insuffisant annoncé : refus avant toute écriture', async () => {
    fs.available = 10;

    await expect(publishExport(input())).rejects.toMatchObject({ code: 'NO_SPACE' });
    expect(place.listing()).toEqual([]);
  });

  it('fichier ouvert dans un autre programme : refus, l’ancien reste', async () => {
    const before = await withOld();
    fs.faults.push({ operation: 'rename', match: 'Roman fictif.docx', code: 'EBUSY', times: 1 });

    await expect(
      publishExport(input({ replace: true, expectedDestination: before })),
    ).rejects.toMatchObject({ code: 'LOCKED' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('échec en mettant le nouveau en place : l’ancien reprend sa place', async () => {
    const before = await withOld();
    fs.faults.push({ operation: 'rename', match: '.partial', code: 'EIO' });

    await expect(
      publishExport(input({ replace: true, expectedDestination: before })),
    ).rejects.toMatchObject({ code: 'IO_ERROR' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('droits refusés et dossier disparu', async () => {
    fs.faults.push({ operation: 'write', code: 'EACCES' });
    await expect(publishExport(input())).rejects.toMatchObject({ code: 'PERMISSION' });

    await expect(
      publishExport(input({ destination: `${place.root}/absent/Roman.docx` })),
    ).rejects.toMatchObject({ code: 'DESTINATION_UNAVAILABLE' });
    expect(place.listing()).toEqual([]);
  });

  it('annulation pendant la validation : rien n’est publié', async () => {
    const before = await withOld();
    const controller = new AbortController();

    await expect(
      publishExport(
        input({
          replace: true,
          expectedDestination: before,
          control: { signal: controller.signal },
          validate: () => {
            controller.abort();
            return Promise.resolve([]);
          },
        }),
      ),
    ).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });
});

describe('Reprise au démarrage', () => {
  it('sans journal, ne touche à rien', async () => {
    await withOld();
    writeFileSync(`${place.destination}.0123abcd.partial`, NEW);

    expect(await recoverExports(fs, place.journal)).toEqual({
      restored: 0,
      completed: 0,
      cleaned: 0,
    });
    expect(place.listing()).toHaveLength(2);
  });

  const journalOf = (step: 'partial' | 'replace') =>
    JSON.stringify({
      version: 1,
      id: ID,
      destination: place.destination,
      partial: `${place.destination}.0123abcd.partial`,
      previous: `${place.destination}.0123abcd.previous`,
      sha256: sha256(NEW),
      step,
    });

  it('ancien fichier de côté, destination absente : il est remis en place', async () => {
    await fs.mkdir(place.journal);
    writeFileSync(`${place.journal}/${ID}.json`, journalOf('replace'));
    writeFileSync(`${place.destination}.0123abcd.previous`, OLD);
    writeFileSync(`${place.destination}.0123abcd.partial`, NEW);

    expect(await recoverExports(fs, place.journal)).toEqual({
      restored: 1,
      completed: 0,
      cleaned: 1,
    });
    expect(readFileSync(place.destination)).toEqual(OLD);
    onlyDestination();
  });

  it('nouveau fichier publié, ancien resté de côté : l’ancien est retiré', async () => {
    await fs.mkdir(place.journal);
    writeFileSync(`${place.journal}/${ID}.json`, journalOf('replace'));
    writeFileSync(`${place.destination}.0123abcd.previous`, OLD);
    writeFileSync(place.destination, NEW);

    expect(await recoverExports(fs, place.journal)).toMatchObject({ completed: 1 });
    expect(readFileSync(place.destination)).toEqual(NEW);
    onlyDestination();
  });

  it('autre fichier sous le nom : l’ancien reste à côté, intact', async () => {
    await fs.mkdir(place.journal);
    writeFileSync(`${place.journal}/${ID}.json`, journalOf('replace'));
    writeFileSync(`${place.destination}.0123abcd.previous`, OLD);
    writeFileSync(place.destination, 'autre fichier fictif');

    await recoverExports(fs, place.journal);
    expect(readFileSync(`${place.destination}.0123abcd.previous`)).toEqual(OLD);
    expect(readFileSync(place.destination, 'utf8')).toBe('autre fichier fictif');
  });

  it('un journal altéré ne vise jamais un autre fichier', async () => {
    await withOld();
    await fs.mkdir(place.journal);
    writeFileSync(
      `${place.journal}/${ID}.json`,
      JSON.stringify({
        version: 1,
        id: ID,
        destination: place.destination,
        partial: place.destination,
        previous: `${place.destination}.0123abcd.previous`,
        sha256: sha256(NEW),
        step: 'partial',
      }),
    );

    await recoverExports(fs, place.journal);

    expect(readFileSync(place.destination)).toEqual(OLD);
    expect(await fs.readdir(place.journal)).toEqual([]);
  });
});
