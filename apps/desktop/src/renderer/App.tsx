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
    <section>
      <button type="button" onClick={() => void run()}>
        Analyser un fichier texte…
      </button>
      <p data-testid="inspection" aria-live="polite">
        {message}
      </p>
    </section>
  );
}

/** Écran d'accueil du socle (L03.04a) : état de l'application. */
export function App() {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    void window.romanStudio.invoke('system:status', request({})).then((response) => {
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
      <FileInspection />
    </main>
  );
}
