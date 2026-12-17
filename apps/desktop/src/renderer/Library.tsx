import { useCallback, useEffect, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, ChoiceGroup, Dialog, StatusMessage, TextArea, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { mutation, request, saves } from './api.ts';
import {
  countLabel,
  filterByKind,
  filterNovels,
  formatDate,
  KIND_LABELS,
  type Novel,
  type NovelEntry,
  type NovelKind,
} from './library.ts';
import { ImportDialog, StoredReportDialog } from './ImportDialog.tsx';
import { Onboarding } from './Onboarding.tsx';

/**
 * Bibliothèque (L05.03, L06.01 ; REQ-FUN-001.01, 001.02, 004.01, 019.01,
 * 025.01 à 025.04) : fiches, recherche, type, vues « En cours »,
 * « Archives » et « Corbeille » ; création, modification, copie,
 * archivage, corbeille et suppression définitive confirmée.
 */

const kindSchema = z.enum(['roman', 'nouvelle']);

const librarySchema = responseSchema(
  z.strictObject({
    novels: z.array(
      z.strictObject({
        projectId: z.string(),
        manuscriptId: z.string(),
        title: z.string(),
        kind: kindSchema,
        synopsis: z.string(),
        archived: z.boolean(),
        trashed: z.boolean(),
        updatedAt: z.string(),
      }),
    ),
  }),
);

/** Réponse d'une commande d'écriture : seul le succès compte ici. */
const writeSchema = responseSchema(z.unknown());

/** Romans importés d'un document Word (L07.03). */
const importedSchema = responseSchema(z.strictObject({ manuscriptIds: z.array(z.string()) }));

export type LibraryView = 'active' | 'archives' | 'corbeille';

const VIEWS: readonly { readonly id: LibraryView; readonly label: string }[] = [
  { id: 'active', label: 'En cours' },
  { id: 'archives', label: 'Archives' },
  { id: 'corbeille', label: 'Corbeille' },
];

const KIND_CHOICES = [
  { value: 'roman' as const, label: 'Roman' },
  { value: 'nouvelle' as const, label: 'Nouvelle' },
];

/** Proposition de reprise de session (L05.04). */
export interface ResumeOffer {
  readonly page: 'accueil' | 'ecriture' | 'reglages';
  readonly manuscriptId: string;
  readonly projectId: string;
  readonly title: string;
}

/** Écriture suivie par l'indicateur de sauvegarde ; renvoie le message d'erreur éventuel. */
async function write(command: string, payload: unknown): Promise<string | undefined> {
  const response = await saves.track(async () =>
    writeSchema.parse(await window.romanStudio.invoke(command, mutation(payload))),
  );
  return response.ok ? undefined : response.error.message;
}

/** Fenêtre « Nouveau roman » : titre et type, sans compte ni réseau. */
function NewNovelDialog({ onCreated }: { readonly onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<NovelKind>('roman');
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const change = (next: boolean) => {
    setOpen(next);
    setTitle('');
    setKind('roman');
    setError(undefined);
  };

  const submit = async () => {
    const trimmed = title.trim();

    if (trimmed === '') {
      setError('Le titre est obligatoire.');
      return;
    }

    setBusy(true);
    const failure = await write('manuscripts:createNovel', { title: trimmed, kind });
    setBusy(false);

    if (failure !== undefined) {
      setError(failure);
      return;
    }

    change(false);
    onCreated();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title="Nouveau roman"
      description="Votre ouvrage reste sur cet ordinateur. Aucun compte n’est nécessaire."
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
        <ChoiceGroup
          legend="Type d’ouvrage"
          choices={KIND_CHOICES}
          value={kind}
          onChange={setKind}
        />
        <Button type="submit" disabled={busy}>
          Créer le roman
        </Button>
      </form>
    </Dialog>
  );
}

/** Fenêtre « Modifier » : titre, type et synopsis (REQ-FUN-025.02). */
function EditNovelDialog({
  novel,
  onSaved,
}: {
  readonly novel: NovelEntry;
  readonly onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(novel.title);
  const [kind, setKind] = useState<NovelKind>(novel.kind);
  const [synopsis, setSynopsis] = useState(novel.synopsis);
  const [error, setError] = useState<string | undefined>(undefined);

  const change = (next: boolean) => {
    setOpen(next);
    setTitle(novel.title);
    setKind(novel.kind);
    setSynopsis(novel.synopsis);
    setError(undefined);
  };

  const submit = async () => {
    if (title.trim() === '') {
      setError('Le titre est obligatoire.');
      return;
    }

    const failure = await write('manuscripts:updateNovel', {
      manuscriptId: novel.manuscriptId,
      title: title.trim(),
      kind,
      synopsis,
    });

    if (failure !== undefined) {
      setError(failure);
      return;
    }

    change(false);
    onSaved();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title={`Modifier « ${novel.title} »`}
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" aria-label={`Modifier ${novel.title}`}>
          Modifier
        </Button>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextField
          label="Titre"
          value={title}
          maxLength={200}
          autoComplete="off"
          onChange={(event) => setTitle(event.target.value)}
          {...(error === undefined ? {} : { error })}
        />
        <ChoiceGroup
          legend="Type d’ouvrage"
          choices={KIND_CHOICES}
          value={kind}
          onChange={setKind}
        />
        <TextArea
          label="Synopsis"
          hint="Facultatif, 5 000 caractères au plus."
          value={synopsis}
          maxLength={5000}
          onChange={(event) => setSynopsis(event.target.value)}
        />
        <Button type="submit">Enregistrer</Button>
      </form>
    </Dialog>
  );
}

/**
 * Suppression définitive (REQ-FUN-025.04) : la fenêtre nomme l'ouvrage et
 * les conséquences ; le bouton ne s'active qu'une fois le titre retapé.
 */
function PurgeDialog({
  novel,
  onPurged,
}: {
  readonly novel: NovelEntry;
  readonly onPurged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  const change = (next: boolean) => {
    setOpen(next);
    setTyped('');
    setError(undefined);
  };

  const submit = async () => {
    const failure = await write('manuscripts:purgeNovel', {
      manuscriptId: novel.manuscriptId,
      confirmTitle: typed,
    });

    if (failure !== undefined) {
      setError(failure);
      return;
    }

    change(false);
    onPurged();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title={`Supprimer définitivement « ${novel.title} » ?`}
      description="Le texte, toutes ses versions et sa fiche seront effacés de cet ordinateur. Cette action ne peut pas être annulée."
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" aria-label={`Supprimer définitivement ${novel.title}`}>
          Supprimer définitivement
        </Button>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextField
          label="Pour confirmer, retapez le titre exact"
          hint={novel.title}
          value={typed}
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
          {...(error === undefined ? {} : { error })}
        />
        <Button type="submit" disabled={typed.trim() !== novel.title}>
          Supprimer définitivement
        </Button>
      </form>
    </Dialog>
  );
}

function NovelCard({
  novel,
  view,
  imported,
  onOpen,
  onChanged,
  onRemoved,
}: {
  readonly novel: NovelEntry;
  readonly view: LibraryView;
  readonly imported: boolean;
  readonly onOpen: (novel: Novel) => void;
  readonly onChanged: () => void;
  readonly onRemoved: (manuscriptId: string) => void;
}) {
  const [error, setError] = useState<string | undefined>(undefined);

  const act = async (command: string, payload: unknown, removed = false) => {
    const failure = await write(command, {
      manuscriptId: novel.manuscriptId,
      ...(payload as object),
    });
    setError(failure);

    if (failure === undefined) {
      if (removed) {
        onRemoved(novel.manuscriptId);
      }
      onChanged();
    }
  };

  return (
    <li className="library__card" data-testid="novel-card">
      <p className="library__kind" data-testid="novel-kind">
        {KIND_LABELS[novel.kind]}
      </p>
      <h2 className="library__title">{novel.title}</h2>
      {novel.synopsis === '' ? null : <p className="library__synopsis">{novel.synopsis}</p>}
      <p className="library__date">Modifié le {formatDate(novel.updatedAt)}</p>
      {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
      <div className="library__actions">
        {view === 'corbeille' ? (
          <>
            <Button
              variant="secondary"
              aria-label={`Restaurer ${novel.title}`}
              onClick={() => void act('manuscripts:trashNovel', { trashed: false })}
            >
              Restaurer
            </Button>
            <PurgeDialog
              novel={novel}
              onPurged={() => {
                onRemoved(novel.manuscriptId);
                onChanged();
              }}
            />
          </>
        ) : (
          <>
            {view === 'active' ? (
              <Button
                variant="secondary"
                onClick={() => onOpen(novel)}
                aria-label={`Ouvrir ${novel.title}`}
              >
                Ouvrir
              </Button>
            ) : null}
            <EditNovelDialog novel={novel} onSaved={onChanged} />
            {imported ? (
              <StoredReportDialog manuscriptId={novel.manuscriptId} title={novel.title} />
            ) : null}
            <Button
              variant="quiet"
              aria-label={`Dupliquer ${novel.title}`}
              onClick={() => void act('manuscripts:duplicateNovel', {})}
            >
              Dupliquer
            </Button>
            <Button
              variant="quiet"
              aria-label={`${view === 'archives' ? 'Désarchiver' : 'Archiver'} ${novel.title}`}
              onClick={() =>
                void act('manuscripts:archiveNovel', { archived: view !== 'archives' })
              }
            >
              {view === 'archives' ? 'Désarchiver' : 'Archiver'}
            </Button>
            <Button
              variant="quiet"
              aria-label={`Mettre ${novel.title} à la corbeille`}
              onClick={() => void act('manuscripts:trashNovel', { trashed: true }, true)}
            >
              Corbeille
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

export function LibraryPage({
  version,
  onOpen,
  onRemoved,
  resume,
  onResume,
  onDismissResume,
  showOnboarding,
  onOnboardingDone,
}: {
  readonly version: string;
  readonly onOpen: (novel: Novel) => void;
  /** Ouvrage retiré (corbeille ou suppression) : à fermer s'il était ouvert. */
  readonly onRemoved: (manuscriptId: string) => void;
  readonly resume: ResumeOffer | null;
  readonly onResume: (resume: ResumeOffer) => void;
  readonly onDismissResume: () => void;
  readonly showOnboarding: boolean;
  readonly onOnboardingDone: () => void;
}) {
  const [view, setView] = useState<LibraryView>('active');
  const [novels, setNovels] = useState<z.infer<typeof librarySchema> | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<NovelKind | 'tous'>('tous');
  const [imported, setImported] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<string | undefined>(undefined);

  const load = useCallback(() => {
    setNovels(null);
    void window.romanStudio.invoke('imports:list', request({})).then((response) => {
      const parsed = importedSchema.parse(response);
      setImported(new Set(parsed.ok ? parsed.data.manuscriptIds : []));
    });
    void window.romanStudio.invoke('manuscripts:library', request({ view })).then((response) => {
      setNovels(librarySchema.parse(response));
    });
  }, [view]);

  useEffect(load, [load]);

  const shown =
    novels?.ok === true ? filterByKind(filterNovels(novels.data.novels, query), kind) : [];

  return (
    <>
      <div className="page__header">
        <h1>Bibliothèque</h1>
        <div className="page__actions">
          <NewNovelDialog
            onCreated={() => {
              setNotice(undefined);
              setView('active');
              load();
            }}
          />
          <ImportDialog
            onImported={(title) => {
              setNotice(`Roman importé : « ${title} ».`);
              setView('active');
              setQuery('');
              load();
            }}
          />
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

      {notice === undefined ? null : (
        <StatusMessage status={{ state: 'success', message: notice }} />
      )}

      {showOnboarding ? <Onboarding onDone={onOnboardingDone} /> : null}

      {resume === null ? null : (
        <section className="panel resume" aria-label="Reprise de session" data-testid="resume">
          <p>
            Reprendre où vous en étiez : <strong>« {resume.title} »</strong> (
            {resume.page === 'ecriture'
              ? 'Écriture'
              : resume.page === 'reglages'
                ? 'Réglages'
                : 'Bibliothèque'}
            )
          </p>
          <div className="page__actions">
            <Button onClick={() => onResume(resume)}>Reprendre</Button>
            <Button variant="quiet" onClick={onDismissResume}>
              Ignorer
            </Button>
          </div>
        </section>
      )}

      <div className="library__views" role="group" aria-label="Vues de la bibliothèque">
        {VIEWS.map((entry) => (
          <Button
            key={entry.id}
            variant={entry.id === view ? 'secondary' : 'quiet'}
            aria-pressed={entry.id === view}
            onClick={() => {
              // Liste vidée dès le clic : l'ancienne vue n'apparaît jamais sous le nouveau bouton.
              if (entry.id !== view) {
                setNovels(null);
              }

              setView(entry.id);
              setQuery('');
            }}
          >
            {entry.label}
          </Button>
        ))}
      </div>

      {novels === null ? (
        <StatusMessage status={{ state: 'loading', message: 'Chargement de la bibliothèque…' }} />
      ) : !novels.ok ? (
        <StatusMessage status={{ state: 'error', message: novels.error.message, onRetry: load }} />
      ) : novels.data.novels.length === 0 ? (
        <p className="library__empty">
          {view === 'active'
            ? 'Aucun roman pour l’instant. Créez le premier avec « Nouveau roman », ou importez un document Word.'
            : view === 'archives'
              ? 'Aucun ouvrage archivé.'
              : 'La corbeille est vide.'}
        </p>
      ) : (
        <>
          <div className="library__filters">
            <TextField
              label="Rechercher un titre"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <ChoiceGroup
              legend="Type"
              value={kind}
              onChange={setKind}
              choices={[
                { value: 'tous', label: 'Tous' },
                { value: 'roman', label: 'Romans' },
                { value: 'nouvelle', label: 'Nouvelles' },
              ]}
            />
          </div>
          <p className="library__count" aria-live="polite" data-testid="library-count">
            {countLabel(shown.length, kind)}
          </p>
          <ul className="library" aria-label="Ouvrages">
            {shown.map((novel) => (
              <NovelCard
                key={novel.manuscriptId}
                novel={novel}
                view={view}
                imported={imported.has(novel.manuscriptId)}
                onOpen={onOpen}
                onChanged={load}
                onRemoved={onRemoved}
              />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
