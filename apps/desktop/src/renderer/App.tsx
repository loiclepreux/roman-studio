import { useCallback, useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage } from '@roman-studio/ui';
import { z } from 'zod';

const statusSchema = responseSchema(
  z.strictObject({
    application: z.string(),
    version: z.string(),
    schemaVersion: z.number(),
    offline: z.boolean(),
    blockedRequests: z.number(),
  }),
);

type Status = z.infer<typeof statusSchema>;

const chooseSchema = responseSchema(
  z.strictObject({ token: z.string(), name: z.string(), expiresInMs: z.number() }),
);

const inspectSchema = responseSchema(
  z.strictObject({
    name: z.string(),
    bytes: z.number(),
    characters: z.number(),
    words: z.number(),
  }),
);

const request = (payload: unknown) => ({ requestId: crypto.randomUUID(), payload });

/**
 * Démonstration des jetons de fichier et du worker isolé (L03.04b) : la
 * fenêtre ne voit qu'un jeton et un nom de fichier, jamais le chemin.
 */
function FileInspection() {
  const [message, setMessage] = useState('Aucun fichier choisi.');

  const run = async () => {
    const chosen = chooseSchema.parse(await window.romanStudio.invoke('files:choose', request({})));

    if (!chosen.ok) {
      setMessage(chosen.error.message);
      return;
    }

    const inspected = inspectSchema.parse(
      await window.romanStudio.invoke('files:inspect', request({ token: chosen.data.token })),
    );

    setMessage(
      inspected.ok
        ? `${inspected.data.name} : ${inspected.data.words} mots, ${inspected.data.characters} caractères`
        : inspected.error.message,
    );
  };

  return (
    <section className="panel" aria-labelledby="analyse-titre">
      <h2 id="analyse-titre">Analyse d’un fichier</h2>
      <Button variant="secondary" onClick={() => void run()}>
        Analyser un fichier texte…
      </Button>
      <p data-testid="inspection" aria-live="polite">
        {message}
      </p>
    </section>
  );
}

/**
 * Écran du socle (L03.04a), au style Royal Midnight (L05.01) : état de
 * l'application, analyse d'un fichier et fenêtre « À propos ».
 */
export function App() {
  const [status, setStatus] = useState<Status | null>(null);

  const load = useCallback(() => {
    setStatus(null);
    void window.romanStudio.invoke('system:status', request({})).then((response) => {
      setStatus(statusSchema.parse(response));
    });
  }, []);

  useEffect(load, [load]);

  if (status === null) {
    return (
      <main className="screen">
        <StatusMessage status={{ state: 'loading', message: 'Démarrage…' }} />
      </main>
    );
  }

  if (!status.ok) {
    return (
      <main className="screen">
        <h1>Roman Studio</h1>
        <StatusMessage
          status={{ state: 'error', message: `Erreur : ${status.error.message}`, onRetry: load }}
        />
      </main>
    );
  }

  const offline = status.data.offline ? 'hors ligne (aucune connexion externe)' : 'en ligne';

  return (
    <main className="screen">
      <header className="screen__header">
        <h1>Roman Studio</h1>
        <Dialog
          title="À propos de Roman Studio"
          description="Atelier d’écriture local : vos romans restent sur cet ordinateur."
          trigger={<Button variant="quiet">À propos</Button>}
        >
          <dl>
            <dt>Version</dt>
            <dd>{status.data.version}</dd>
            <dt>Réseau</dt>
            <dd>{offline}</dd>
          </dl>
        </Dialog>
      </header>
      <p>Socle de l’application — version {status.data.version}</p>
      <dl className="panel">
        <dt>Base de données</dt>
        <dd data-testid="schema-version">schéma {status.data.schemaVersion}</dd>
        <dt>Réseau</dt>
        <dd data-testid="offline">{offline}</dd>
      </dl>
      <FileInspection />
    </main>
  );
}
