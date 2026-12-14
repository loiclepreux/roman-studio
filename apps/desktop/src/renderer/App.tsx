import { useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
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

/** Écran d'accueil du socle (L03.04a) : état de l'application. */
export function App() {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    void window.romanStudio
      .invoke('system:status', { requestId: crypto.randomUUID(), payload: {} })
      .then((response) => {
        setStatus(statusSchema.parse(response));
      });
  }, []);

  if (status === null) {
    return <main className="screen">Démarrage…</main>;
  }

  if (!status.ok) {
    return (
      <main className="screen">
        <h1>Roman Studio</h1>
        <p role="alert">Erreur : {status.error.message}</p>
      </main>
    );
  }

  return (
    <main className="screen">
      <h1>Roman Studio</h1>
      <p>Socle de l’application — version {status.data.version}</p>
      <dl>
        <dt>Base de données</dt>
        <dd data-testid="schema-version">schéma {status.data.schemaVersion}</dd>
        <dt>Réseau</dt>
        <dd data-testid="offline">
          {status.data.offline ? 'hors ligne (aucune connexion externe)' : 'en ligne'}
        </dd>
      </dl>
    </main>
  );
}
