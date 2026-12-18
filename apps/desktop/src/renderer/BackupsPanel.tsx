import { useCallback, useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, type Status } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

const statusSchema = responseSchema(
  z.strictObject({
    lastAt: z.string().nullable(),
    running: z.boolean(),
    failure: z.unknown(),
    restore: z.unknown(),
  }),
);

const foldersSchema = responseSchema(
  z.strictObject({
    local: z.string(),
    secondary: z.string().nullable(),
    lastCopy: z.strictObject({ at: z.string(), ok: z.boolean() }).nullable(),
  }),
);

const listSchema = responseSchema(
  z.strictObject({
    backups: z.array(
      z.strictObject({
        name: z.string(),
        createdAt: z.string(),
        bytes: z.number(),
        local: z.boolean(),
        secondary: z.boolean(),
        kept: z.boolean(),
      }),
    ),
  }),
);

const runSchema = responseSchema(z.object({ name: z.string() }));

type Folders = Extract<z.infer<typeof foldersSchema>, { ok: true }>['data'];
type Backup = Extract<z.infer<typeof listSchema>, { ok: true }>['data']['backups'][number];

/** « le 18/12/2026 à 14:02 » */
export function when(iso: string): string {
  const date = new Date(iso);
  return `le ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

/** Taille lisible : « 850 Ko », « 12,4 Mo ». */
export function size(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${String(Math.max(1, Math.round(bytes / 1024)))} Ko`;
  }

  return `${(bytes / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
}

function places(backup: Backup): string {
  if (backup.local && backup.secondary) {
    return 'local et second dossier';
  }

  return backup.local ? 'local' : 'second dossier';
}

const invoke = (command: string, payload: unknown = {}) =>
  window.romanStudio.invoke(command, request(payload));

/**
 * Restauration complète (L08.05 ; REQ-FUN-073.04) : confirmation, puis
 * relecture de la sauvegarde, sauvegarde de l'état actuel et redémarrage.
 * Une sauvegarde abîmée est refusée : rien n'est touché.
 */
function RestoreBackupDialog({ backup }: { readonly backup: Backup }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const label = `sauvegarde du ${when(backup.createdAt).slice(3)}`;

  const restore = async () => {
    setBusy(true);
    setStatus({ state: 'loading', message: 'Vérification de la sauvegarde…' });
    const result = responseSchema(z.object({ restoredAt: z.string() })).safeParse(
      await invoke('backups:restore', {
        name: backup.name,
        from: backup.local ? 'local' : 'secondary',
      }),
    );

    if (result.success && result.data.ok) {
      setStatus({ state: 'loading', message: 'Redémarrage de Roman Studio…' });
      return;
    }

    setBusy(false);
    setStatus({
      state: 'error',
      message:
        result.success && !result.data.ok
          ? result.data.error.message
          : 'La restauration n’a pas pu être préparée. Votre espace actuel est intact.',
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setOpen(next);
          setStatus(null);
        }
      }}
      title={`Restaurer la ${label} ?`}
      description="Tout l’espace (romans, images, documents importés) reviendra à cet état. L’état actuel sera d’abord sauvegardé : rien ne sera perdu. L’application redémarrera."
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" aria-label={`Restaurer la ${label}`}>
          Restaurer
        </Button>
      }
    >
      {status === null ? null : <StatusMessage status={status} />}
      <Button disabled={busy} onClick={() => void restore()}>
        Restaurer et redémarrer
      </Button>
    </Dialog>
  );
}

/**
 * Sauvegardes dans Réglages (L08.04 ; REQ-FUN-073.03) : dernière
 * sauvegarde, « Sauvegarder maintenant », dossiers (local et second),
 * liste des sauvegardes gardées. La restauration viendra avec L08.05.
 */
export function BackupsPanel() {
  const [lastAt, setLastAt] = useState<string | null | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [folders, setFolders] = useState<Folders | null>(null);
  const [backups, setBackups] = useState<readonly Backup[]>([]);
  const [message, setMessage] = useState<Status | null>(null);
  const [folderMessage, setFolderMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [status, folderList, list] = await Promise.all([
      invoke('backups:status'),
      invoke('backups:folders'),
      invoke('backups:list'),
    ]);
    const parsedStatus = statusSchema.parse(status);
    const parsedFolders = foldersSchema.parse(folderList);
    const parsedList = listSchema.parse(list);

    if (parsedStatus.ok) {
      setLastAt(parsedStatus.data.lastAt);
      setRunning(parsedStatus.data.running);
    }

    setFolders(parsedFolders.ok ? parsedFolders.data : null);
    setBackups(parsedList.ok ? parsedList.data.backups : []);
    return parsedStatus.ok && parsedStatus.data.running;
  }, []);

  // Sauvegarde déjà en cours (fermeture d'un autre écran, quotidienne) : suivie.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;

    const follow = async () => {
      if ((await load()) && active) {
        timer = setTimeout(() => void follow(), 1000);
      }
    };

    void follow();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load]);

  const run = async () => {
    setRunning(true);
    setMessage({ state: 'loading', message: 'Sauvegarde en cours…' });
    const result = runSchema.safeParse(await invoke('backups:run'));
    setMessage(
      result.success && result.data.ok
        ? { state: 'success', message: 'Sauvegarde terminée.' }
        : {
            state: 'error',
            message:
              result.success && !result.data.ok
                ? result.data.error.message
                : 'La sauvegarde a échoué. Vos sauvegardes précédentes sont intactes.',
          },
    );
    await load();
    setRunning(false);
  };

  const changeFolder = async (command: 'backups:chooseSecondary' | 'backups:removeSecondary') => {
    const result = foldersSchema.parse(await invoke(command));

    if (result.ok) {
      setFolderMessage(null);
      setFolders(result.data);
      await load();
    } else if (result.error.code !== 'CANCELLED') {
      setFolderMessage(result.error.message);
    }
  };

  const open = async (folder: 'local' | 'secondary') => {
    const result = responseSchema(z.unknown()).parse(await invoke('backups:open', { folder }));
    setFolderMessage(result.ok ? null : result.error.message);
  };

  const copyFailed = folders?.secondary !== null && folders?.lastCopy?.ok === false;

  return (
    <section className="panel backups" aria-labelledby="sauvegardes-titre">
      <h2 id="sauvegardes-titre">Sauvegardes</h2>
      <p data-testid="backup-last">
        {lastAt === undefined
          ? 'Chargement…'
          : lastAt === null
            ? 'Aucune sauvegarde pour l’instant.'
            : `Dernière sauvegarde ${when(lastAt)}.`}
      </p>
      <div className="backups__actions">
        <Button onClick={() => void run()} disabled={running}>
          {running ? 'Sauvegarde en cours…' : 'Sauvegarder maintenant'}
        </Button>
      </div>
      {message === null || message.state === 'loading' ? null : <StatusMessage status={message} />}

      <h3>Emplacements</h3>
      <dl className="backups__folders">
        <dt>Dossier local</dt>
        <dd>
          <span data-testid="backup-local" className="backups__path">
            {folders?.local ?? '…'}
          </span>
          <Button variant="quiet" onClick={() => void open('local')}>
            Ouvrir le dossier local
          </Button>
        </dd>
        <dt>Second dossier (clé USB, NAS, dossier synchronisé)</dt>
        <dd>
          <span data-testid="backup-secondary" className="backups__path">
            {folders?.secondary ?? 'aucun'}
          </span>
          {folders?.secondary === null ? (
            <Button
              variant="secondary"
              onClick={() => void changeFolder('backups:chooseSecondary')}
            >
              Choisir un second dossier…
            </Button>
          ) : (
            <>
              <Button variant="quiet" onClick={() => void open('secondary')}>
                Ouvrir le second dossier
              </Button>
              <Button variant="quiet" onClick={() => void changeFolder('backups:chooseSecondary')}>
                Changer de second dossier…
              </Button>
              <Button variant="quiet" onClick={() => void changeFolder('backups:removeSecondary')}>
                Retirer le second dossier
              </Button>
            </>
          )}
        </dd>
      </dl>
      {copyFailed && folders.lastCopy !== null ? (
        <p role="status" data-testid="secondary-unavailable">
          Second dossier indisponible lors de la dernière sauvegarde ({when(folders.lastCopy.at)}).
          La sauvegarde locale est faite ; la copie se fera à la prochaine sauvegarde.
        </p>
      ) : null}
      {folderMessage === null ? null : (
        <StatusMessage status={{ state: 'error', message: folderMessage }} />
      )}

      <h3 id="sauvegardes-gardees">Sauvegardes gardées</h3>
      <p>
        Gardées : une par jour sur 7 jours, une par semaine sur 4 semaines, une par mois sur 6 mois
        ; la plus récente toujours.
      </p>
      {backups.length === 0 ? (
        <p>Aucune sauvegarde.</p>
      ) : (
        <table
          className="backups__list"
          data-testid="backup-list"
          aria-labelledby="sauvegardes-gardees"
        >
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Taille</th>
              <th scope="col">Emplacement</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {backups.map((backup) => (
              <tr key={backup.name}>
                <td>{when(backup.createdAt)}</td>
                <td>{size(backup.bytes)}</td>
                <td>{places(backup)}</td>
                <td>
                  <RestoreBackupDialog backup={backup} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
