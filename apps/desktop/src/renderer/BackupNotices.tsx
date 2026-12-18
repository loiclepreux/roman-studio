import { useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, StatusMessage } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

const statusSchema = responseSchema(
  z.strictObject({
    lastAt: z.string().nullable(),
    running: z.boolean(),
    failure: z
      .strictObject({
        at: z.string(),
        trigger: z.enum(['close', 'daily', 'manual']),
        reason: z.enum(['timeout', 'error']),
      })
      .nullable(),
    restore: z
      .strictObject({
        outcome: z.enum(['restored', 'cancelled']),
        restoredAt: z.string(),
        safetyAt: z.string().nullable(),
      })
      .nullable(),
  }),
);

type Data = Extract<z.infer<typeof statusSchema>, { ok: true }>['data'];
type Failure = NonNullable<Data['failure']>;
type Restore = NonNullable<Data['restore']>;

declare global {
  interface Window {
    /** Appelé par le processus principal avant la sauvegarde de fermeture (L08.03). */
    rsClosingBackup?: () => void;
  }
}

/** « le 18/12/2026 à 14:02 », ou rien si la date est illisible. */
function on(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : ` le ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
}

/** Message de restauration (L08.05), au démarrage qui a suivi. */
export function restoreMessage(restore: Restore): string {
  if (restore.outcome === 'cancelled') {
    return `La restauration de la sauvegarde du${on(restore.restoredAt).slice(3)} n’a pas pu se terminer : votre espace est resté tel qu’il était.`;
  }

  const safety =
    restore.safetyAt === null
      ? ''
      : ` L’état précédent est gardé dans la sauvegarde du${on(restore.safetyAt).slice(3)}.`;
  return `Espace restauré à l’état du${on(restore.restoredAt).slice(3)}.${safety}`;
}

/** Message d'échec d'une sauvegarde automatique, sans chemin ni détail technique. */
export function failureMessage(failure: Failure): string {
  const when = on(failure.at);
  const which =
    failure.trigger === 'close' ? 'La sauvegarde de fermeture' : 'La sauvegarde quotidienne';
  const what = failure.reason === 'timeout' ? 'n’a pas pu se terminer à temps' : 'a échoué';
  return `${which}${when} ${what}. Vos sauvegardes précédentes sont intactes ; une nouvelle sauvegarde sera faite à la prochaine fermeture.`;
}

/**
 * Sauvegardes (L08.03) : message « Sauvegarde avant fermeture… » pendant la
 * sauvegarde de fermeture, et signalement, au démarrage, d'une sauvegarde
 * automatique qui n'a pas abouti.
 */
export function BackupNotices() {
  const [closing, setClosing] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [restore, setRestore] = useState<Restore | null>(null);

  useEffect(() => {
    window.rsClosingBackup = () => {
      setClosing(true);
    };
    void window.romanStudio.invoke('backups:status', request({})).then((response) => {
      const parsed = statusSchema.safeParse(response);
      setFailure(parsed.success && parsed.data.ok ? parsed.data.data.failure : null);
      setRestore(parsed.success && parsed.data.ok ? parsed.data.data.restore : null);
    });

    return () => {
      delete window.rsClosingBackup;
    };
  }, []);

  return (
    <>
      {restore === null ? null : (
        <div className="backup-notice" data-testid="restore-notice">
          <StatusMessage
            status={{
              state: restore.outcome === 'restored' ? 'success' : 'error',
              message: restoreMessage(restore),
            }}
          >
            <Button
              variant="secondary"
              onClick={() => {
                // Retiré une fois l'accusé enregistré : il ne reviendra pas.
                void window.romanStudio
                  .invoke('backups:dismissRestore', request({}))
                  .finally(() => {
                    setRestore(null);
                  });
              }}
            >
              Compris
            </Button>
          </StatusMessage>
        </div>
      )}
      {failure === null ? null : (
        <div className="backup-notice" data-testid="backup-failure">
          <StatusMessage status={{ state: 'error', message: failureMessage(failure) }}>
            <Button
              variant="secondary"
              onClick={() => {
                // Retiré une fois l'accusé enregistré : il ne reviendra pas.
                void window.romanStudio.invoke('backups:dismiss', request({})).finally(() => {
                  setFailure(null);
                });
              }}
            >
              Compris
            </Button>
          </StatusMessage>
        </div>
      )}
      {closing ? (
        <div className="closing-backup" data-testid="closing-backup">
          <StatusMessage status={{ state: 'loading', message: 'Sauvegarde avant fermeture…' }} />
        </div>
      ) : null}
    </>
  );
}
