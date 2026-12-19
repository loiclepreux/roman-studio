import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, StatusMessage } from '@roman-studio/ui';
import logoUrl from '@roman-studio/ui/logo.svg';
import { z } from 'zod';

import { leaveGuard, mutation, request, saves } from './api.ts';
import { BackupNotices } from './BackupNotices.tsx';
import { BackupsPanel } from './BackupsPanel.tsx';
import { ExportStylesPanel } from './ExportStylesPanel.tsx';
import { LibraryPage, type ResumeOffer } from './Library.tsx';
import { WritingPage } from './Writing.tsx';
import type { Novel } from './library.ts';
import { saveLabel } from './saving.ts';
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

const sessionSchema = responseSchema(
  z.strictObject({
    resume: z
      .strictObject({
        page: z.enum(['accueil', 'ecriture', 'reglages']),
        manuscriptId: z.string(),
        projectId: z.string(),
        title: z.string(),
      })
      .nullable(),
    onboardingDone: z.boolean(),
  }),
);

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

/** Indicateur de sauvegarde (L05.04 ; REQ-FUN-019.03). */
function SaveIndicator() {
  const state = useSyncExternalStore(saves.subscribe, saves.getSnapshot);

  return (
    <span className="save-indicator">
      Sauvegarde :
      <span data-testid="save-state" data-state={state.kind} role="status">
        {saveLabel(state)}
      </span>
      {state.kind === 'error' ? (
        <Button variant="quiet" onClick={state.retry}>
          Réessayer
        </Button>
      ) : null}
    </span>
  );
}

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
      <h2 id="analyse-titre">Diagnostic : analyse d’un fichier</h2>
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

/**
 * Réglages : sauvegardes (L08.04), exportation (L09.03), confidentialité en
 * lecture seule (L04.04).
 */
function SettingsPage({ onReplayOnboarding }: { readonly onReplayOnboarding: () => void }) {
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
      <BackupsPanel />
      <ExportStylesPanel />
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
      <section className="panel" aria-labelledby="presentation-titre">
        <h2 id="presentation-titre">Présentation</h2>
        <Button variant="secondary" onClick={onReplayOnboarding}>
          Revoir la présentation
        </Button>
      </section>
      <FileInspection />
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
  // Roman ouvert : conservé d'un atelier à l'autre (REQ-FUN-019.02).
  const [novel, setNovel] = useState<Novel | null>(null);
  // Reprise proposée au démarrage (REQ-FUN-019.04) et assistant (005.01).
  const [resume, setResume] = useState<ResumeOffer | null>(null);
  const [onboardingDone, setOnboardingDone] = useState(true);

  /** Change d'atelier et retient la session (atelier et roman, jamais de texte). */
  const navigate = useCallback((next: Page, opened: Novel | null) => {
    // Texte non enregistré après un échec : l'atelier Écriture reste
    // affiché avec son message d'erreur (L06.03 ; REQ-FUN-027.04).
    if (leaveGuard.blocked() !== undefined) {
      return;
    }

    setPage(next);
    setNovel(opened);
    setResume(null);

    if (next === 'accueil' || next === 'ecriture' || next === 'reglages') {
      void window.romanStudio.invoke(
        'session:save',
        mutation({ page: next, manuscriptId: opened?.manuscriptId ?? null }),
      );
    }
  }, []);

  const load = useCallback(() => {
    setStatus(null);
    void Promise.all([
      window.romanStudio.invoke('system:status', request({})),
      window.romanStudio.invoke('system:modules', request({})),
      window.romanStudio.invoke('session:get', request({})),
    ]).then(([statusResponse, modulesResponse, sessionResponse]) => {
      const parsedModules = modulesSchema.parse(modulesResponse);
      const session = sessionSchema.parse(sessionResponse);
      setModules(parsedModules.ok ? parsedModules.data.modules : []);
      setResume(session.ok ? session.data.resume : null);
      setOnboardingDone(session.ok ? session.data.onboardingDone : true);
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
      <WritingPage novel={novel} />
    ) : page === 'reglages' ? (
      <SettingsPage
        onReplayOnboarding={() => {
          void window.romanStudio.invoke('session:resetOnboarding', mutation({})).then(() => {
            setOnboardingDone(false);
            navigate('accueil', novel);
          });
        }}
      />
    ) : (
      <LibraryPage
        version={status.data.version}
        onOpen={(opened) => navigate('ecriture', opened)}
        onRemoved={(manuscriptId) => {
          if (novel?.manuscriptId === manuscriptId) {
            navigate('accueil', null);
          }
        }}
        resume={resume}
        onResume={(target) => {
          navigate(target.page, {
            projectId: target.projectId,
            manuscriptId: target.manuscriptId,
            title: target.title,
            updatedAt: '',
          });
        }}
        onDismissResume={() => setResume(null)}
        showOnboarding={!onboardingDone}
        onOnboardingDone={() => {
          setOnboardingDone(true);
          void window.romanStudio.invoke('session:completeOnboarding', mutation({}));
        }}
      />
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
              label="Bibliothèque"
              active={page === 'accueil'}
              onSelect={() => navigate('accueil', novel)}
            />
          </li>
          {workshops.map((workshop) => (
            <li key={workshop.id}>
              <NavigationItem
                label={workshop.label}
                active={page === workshop.id}
                available={workshop.available}
                onSelect={() => navigate(workshop.id, novel)}
              />
            </li>
          ))}
        </ul>
      </nav>
      <main id="contenu" className="shell__main" tabIndex={-1}>
        <BackupNotices />
        {content}
      </main>
      <footer className="shell__status">
        <SaveIndicator />
        <span>
          Roman ouvert : <span data-testid="current-novel">{novel?.title ?? 'aucun'}</span>
        </span>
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
