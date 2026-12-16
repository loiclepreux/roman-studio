import { useCallback, useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, TextField } from '@roman-studio/ui';
import logoUrl from '@roman-studio/ui/logo.svg';
import { z } from 'zod';

import { filterNovels, formatDate, type Novel } from './library.ts';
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

const librarySchema = responseSchema(
  z.strictObject({
    novels: z.array(
      z.strictObject({
        projectId: z.string(),
        manuscriptId: z.string(),
        title: z.string(),
        updatedAt: z.string(),
      }),
    ),
  }),
);

const createdSchema = responseSchema(
  z.strictObject({ projectId: z.string(), manuscriptId: z.string() }),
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

/** Fenêtre « Nouveau roman » : un titre, rien d'autre (sans compte ni réseau). */
function NewNovelDialog({ onCreated }: { readonly onCreated: (novel: Novel) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const change = (next: boolean) => {
    setOpen(next);
    setTitle('');
    setError(undefined);
  };

  const submit = async () => {
    const trimmed = title.trim();

    if (trimmed === '') {
      setError('Le titre est obligatoire.');
      return;
    }

    setBusy(true);
    const created = createdSchema.parse(
      await window.romanStudio.invoke('manuscripts:createNovel', {
        ...request({ title: trimmed }),
        commandId: crypto.randomUUID(),
      }),
    );
    setBusy(false);

    if (!created.ok) {
      setError(created.error.message);
      return;
    }

    change(false);
    onCreated({ ...created.data, title: trimmed, updatedAt: new Date().toISOString() });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title="Nouveau roman"
      description="Votre roman reste sur cet ordinateur. Aucun compte n’est nécessaire."
      closeLabel="Annuler"
      trigger={<Button>Nouveau roman</Button>}
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextField
          label="Titre du roman"
          value={title}
          maxLength={200}
          autoComplete="off"
          onChange={(event) => setTitle(event.target.value)}
          {...(error === undefined ? {} : { error })}
        />
        <Button type="submit" disabled={busy}>
          Créer le roman
        </Button>
      </form>
    </Dialog>
  );
}

/**
 * Accueil et bibliothèque (L05.03 ; REQ-FUN-001.01, 001.02, 019.01) :
 * fiches des romans, recherche par titre, création sans compte.
 */
function LibraryPage({
  version,
  onOpen,
}: {
  readonly version: string;
  readonly onOpen: (novel: Novel) => void;
}) {
  const [novels, setNovels] = useState<z.infer<typeof librarySchema> | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(() => {
    setNovels(null);
    void window.romanStudio.invoke('manuscripts:library', request({})).then((response) => {
      setNovels(librarySchema.parse(response));
    });
  }, []);

  useEffect(load, [load]);

  const shown = novels?.ok === true ? filterNovels(novels.data.novels, query) : [];

  return (
    <>
      <div className="page__header">
        <h1>Bibliothèque</h1>
        <div className="page__actions">
          <NewNovelDialog onCreated={() => load()} />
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
      </div>

      {novels === null ? (
        <StatusMessage status={{ state: 'loading', message: 'Chargement de la bibliothèque…' }} />
      ) : !novels.ok ? (
        <StatusMessage status={{ state: 'error', message: novels.error.message, onRetry: load }} />
      ) : novels.data.novels.length === 0 ? (
        <p className="library__empty">
          Aucun roman pour l’instant. Créez le premier avec « Nouveau roman ».
        </p>
      ) : (
        <>
          <div className="library__search">
            <TextField
              label="Rechercher un titre"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <p className="library__count" aria-live="polite" data-testid="library-count">
            {shown.length} roman{shown.length > 1 ? 's' : ''}
          </p>
          <ul className="library" aria-label="Romans">
            {shown.map((novel) => (
              <li key={novel.manuscriptId} className="library__card" data-testid="novel-card">
                <h2 className="library__title">{novel.title}</h2>
                <p className="library__date">Modifié le {formatDate(novel.updatedAt)}</p>
                <Button
                  variant="secondary"
                  onClick={() => onOpen(novel)}
                  aria-label={`Ouvrir ${novel.title}`}
                >
                  Ouvrir
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function WritingPage({ novel }: { readonly novel: Novel | null }) {
  return (
    <>
      <h1>Écriture</h1>
      {novel === null ? (
        <p>Aucun roman ouvert : choisissez-en un dans la bibliothèque.</p>
      ) : (
        <p>
          Roman ouvert : <strong data-testid="writing-title">{novel.title}</strong>
        </p>
      )}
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
      <WritingPage novel={novel} />
    ) : page === 'reglages' ? (
      <SettingsPage />
    ) : (
      <LibraryPage
        version={status.data.version}
        onOpen={(opened) => {
          setNovel(opened);
          setPage('ecriture');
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
