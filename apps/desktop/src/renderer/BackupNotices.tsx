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
  }),
);

type Failure = NonNullable<Extract<z.infer<typeof statusSchema>, { ok: true }>['data']['failure']>;

declare global {
  interface Window {
    /** Appelé par le processus principal avant la sauvegarde de fermeture (L08.03). */
    rsClosingBackup?: () => void;
  }
}

/** Message d'échec d'une sauvegarde automatique, sans chemin ni détail technique. */
export function failureMessage(failure: Failure): string {
  const date = new Date(failure.at);
  const when = Number.isNaN(date.getTime())
    ? ''
    : ` le ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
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

  useEffect(() => {
    window.rsClosingBackup = () => {
      setClosing(true);
    };
    void window.romanStudio.invoke('backups:status', request({})).then((response) => {
      const parsed = statusSchema.safeParse(response);
      setFailure(parsed.success && parsed.data.ok ? parsed.data.data.failure : null);
    });

    return () => {
      delete window.rsClosingBackup;
    };
  }, []);

  return (
    <>
      {failure === null ? null : (
        <div className="backup-notice" data-testid="backup-failure">
          <StatusMessage status={{ state: 'error', message: failureMessage(failure) }}>
            <Button
              variant="secondary"
              onClick={() => {
                setFailure(null);
                void window.romanStudio.invoke('backups:dismiss', request({}));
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
