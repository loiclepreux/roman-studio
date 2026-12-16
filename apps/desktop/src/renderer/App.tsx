import { useCallback, useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage } from '@roman-studio/ui';
import logoUrl from '@roman-studio/ui/logo.svg';
import { z } from 'zod';

import { workshopEntries, type WorkshopEntry } from './workshops.ts';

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

const modulesSchema = responseSchema(z.strictObject({ modules: z.array(z.string()) }));

const privacySchema = responseSchema(
  z.strictObject({
    profile: z.string(),
    permissions: z.array(
      z.strictObject({ provider: z.string(), category: z.string(), grantedAt: z.string() }),
    ),
  }),
);

const PROFILE_LABELS: Readonly<Record<string, string>> = {
  standard: 'Standard',
  prive: 'Privé',
  confidentiel: 'Confidentiel',
  'local-strict': 'Local strict',
};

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

type Page = 'accueil' | WorkshopEntry['id'];

/** Page d'accueil provisoire : état du socle et analyse d'un fichier (L05.03 la remplace). */
function HomePage({ version }: { readonly version: string }) {
  return (
    <>
      <div className="page__header">
        <h1>Accueil</h1>
        <Dialog
          title="À propos de Roman Studio"
          description="Atelier d’écriture local : vos romans restent sur cet ordinateur."
          trigger={<Button variant="quiet">À propos</Button>}
        >
          <dl>
            <dt>Version</dt>
            <dd>{version}</dd>
            <dt>Réseau</dt>
            <dd>hors ligne (aucune connexion externe)</dd>
          </dl>
        </Dialog>
      </div>
      <p>Socle de l’application — version {version}</p>
      <FileInspection />
    </>
  );
}

function WritingPage() {
  return (
    <>
      <h1>Écriture</h1>
      <p>L’éditeur arrive au lot L06.</p>
    </>
  );
}

/** Réglages : confidentialité en lecture seule (L04.04 ; les choix viendront avec L05.04). */
function SettingsPage() {
  const [privacy, setPrivacy] = useState<z.infer<typeof privacySchema> | null>(null);

  const load = useCallback(() => {
    setPrivacy(null);
    void window.romanStudio.invoke('privacy:get', request({})).then((response) => {
      setPrivacy(privacySchema.parse(response));
    });
  }, []);

  useEffect(load, [load]);

  return (
    <>
      <h1>Réglages</h1>
      <section className="panel" aria-labelledby="confidentialite-titre">
        <h2 id="confidentialite-titre">Confidentialité</h2>
        {privacy === null ? (
          <StatusMessage status={{ state: 'loading', message: 'Chargement…' }} />
        ) : privacy.ok ? (
          <dl>
            <dt>Profil</dt>
            <dd data-testid="privacy-profile">
              {PROFILE_LABELS[privacy.data.profile] ?? privacy.data.profile}
            </dd>
            <dt>Connexions externes autorisées</dt>
            <dd>
              {privacy.data.permissions.length === 0 ? 'aucune' : privacy.data.permissions.length}
            </dd>
          </dl>
        ) : (
          <StatusMessage
            status={{ state: 'error', message: privacy.error.message, onRetry: load }}
          />
        )}
      </section>
    </>
  );
}

function NavigationItem({
  label,
  active,
  available = true,
  onSelect,
}: {
  readonly label: string;
  readonly active: boolean;
  readonly available?: boolean;
  readonly onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className="nav-item"
      aria-current={active ? 'page' : undefined}
      aria-disabled={available ? undefined : true}
      onClick={available ? onSelect : undefined}
    >
      <span>{label}</span>
      {available ? null : <span className="nav-item__badge">bientôt disponible</span>}
    </button>
  );
}

/**
 * Fenêtre de l'application (L05.02 ; REQ-FUN-001.03, 019.02, 024.01,
 * 024.03) : navigation des ateliers à gauche (repliée en haut quand la
 * fenêtre est étroite ou zoomée), zone de travail, barre d'état.
 */
export function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [modules, setModules] = useState<readonly string[]>([]);
  const [page, setPage] = useState<Page>('accueil');

  const load = useCallback(() => {
    setStatus(null);
    void Promise.all([
      window.romanStudio.invoke('system:status', request({})),
      window.romanStudio.invoke('system:modules', request({})),
    ]).then(([statusResponse, modulesResponse]) => {
      const parsedModules = modulesSchema.parse(modulesResponse);
      setModules(parsedModules.ok ? parsedModules.data.modules : []);
      setStatus(statusSchema.parse(statusResponse));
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

  const workshops = workshopEntries(modules);
  const content =
    page === 'ecriture' ? (
      <WritingPage />
    ) : page === 'reglages' ? (
      <SettingsPage />
    ) : (
      <HomePage version={status.data.version} />
    );

  return (
    <div className="shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <nav className="shell__nav" aria-label="Navigation principale">
        <div className="shell__brand">
          <img src={logoUrl} alt="Logo de Roman Studio" width={40} height={40} />
          <span>Roman Studio</span>
        </div>
        <ul className="shell__menu">
          <li>
            <NavigationItem
              label="Accueil"
              active={page === 'accueil'}
              onSelect={() => setPage('accueil')}
            />
          </li>
          {workshops.map((workshop) => (
            <li key={workshop.id}>
              <NavigationItem
                label={workshop.label}
                active={page === workshop.id}
                available={workshop.available}
                onSelect={() => setPage(workshop.id)}
              />
            </li>
          ))}
        </ul>
      </nav>
      <main id="contenu" className="shell__main" tabIndex={-1}>
        {content}
      </main>
      <footer className="shell__status">
        <span>
          Réseau :{' '}
          <span data-testid="offline">{status.data.offline ? 'hors ligne' : 'en ligne'}</span>
        </span>
        <span>
          Base de données :{' '}
          <span data-testid="schema-version">schéma {status.data.schemaVersion}</span>
        </span>
      </footer>
    </div>
  );
}
