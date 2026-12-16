import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  diffBlocks,
  SceneEditor,
  type BlockChange,
  type SceneBlock,
  type SceneEditorHandle,
} from '@roman-studio/editor';
import { responseSchema, rsBlockSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { mutation, request, saves } from './api.ts';
import type { Novel } from './library.ts';

/**
 * Atelier Écriture (L06.02 ; REQ-FUN-027.01, 027.02, 029.01, 029.03,
 * 029.04) : plan du roman (chapitres, scènes), une scène ouverte à la fois
 * dans l'éditeur. Le texte est enregistré avec Ctrl+S, au changement de
 * scène ou d'atelier et à la fermeture de l'application ; l'enregistrement
 * automatique viendra en L06.03.
 */

const sceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  blocks: z.array(rsBlockSchema),
});

const chapterSchema = z.object({ id: z.string(), title: z.string(), scenes: z.array(sceneSchema) });

const snapshotSchema = responseSchema(
  z
    .object({
      revision: z.object({ sequence: z.number() }).loose(),
      state: z.object({ chapters: z.array(chapterSchema) }),
    })
    .loose(),
);

const changedSchema = responseSchema(
  z.object({ revision: z.object({ sequence: z.number() }).loose() }).loose(),
);

type Chapter = z.infer<typeof chapterSchema>;
type Scene = z.infer<typeof sceneSchema>;

/** Taille maximale d'une écriture (limite du domaine : 1 000 modifications). */
const MAX_CHANGES = 1000;

type TreeChange =
  | { readonly op: 'addChapter'; readonly chapterId: string; readonly title: string }
  | {
      readonly op: 'addScene';
      readonly chapterId: string;
      readonly sceneId: string;
      readonly title: string;
    }
  | { readonly op: 'renameChapter'; readonly chapterId: string; readonly title: string }
  | { readonly op: 'renameScene'; readonly sceneId: string; readonly title: string };

const sceneTitle = (scene: { readonly title: string }) =>
  scene.title.trim() === '' ? 'Sans titre' : scene.title;

/** Fenêtre « Renommer » d'un chapitre ou d'une scène. */
function RenameDialog({
  what,
  current,
  onRename,
}: {
  readonly what: 'le chapitre' | 'la scène';
  readonly current: string;
  readonly onRename: (title: string) => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(current);
  const [error, setError] = useState<string | undefined>(undefined);
  const label = `Renommer ${what} ${current === '' ? 'sans titre' : current}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setTitle(current);
        setError(undefined);
      }}
      title={`Renommer ${what}`}
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" className="writing__small" aria-label={label}>
          Renommer
        </Button>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void onRename(title.trim()).then((failure) => {
            if (failure === undefined) {
              setOpen(false);
            } else {
              setError(failure);
            }
          });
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
        <Button type="submit">Renommer</Button>
      </form>
    </Dialog>
  );
}

declare global {
  interface Window {
    /** Appelé par le processus principal avant la fermeture de la fenêtre. */
    rsBeforeClose?: () => Promise<void>;
  }
}

function Writer({ novel }: { readonly novel: Novel }) {
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [actionError, setActionError] = useState<string | undefined>(undefined);

  const sequence = useRef(0);
  const editor = useRef<SceneEditorHandle>(null);
  const dirtyRef = useRef(false);
  /** Dernier contenu enregistré de chaque scène (référence des différences). */
  const saved = useRef(new Map<string, readonly SceneBlock[]>());
  /** File des écritures : une seule à la fois, dans l'ordre. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const sceneRef = useRef<string | null>(null);
  sceneRef.current = sceneId;

  const read = useCallback(async () => {
    const response = snapshotSchema.parse(
      await window.romanStudio.invoke(
        'manuscripts:read',
        request({ manuscriptId: novel.manuscriptId }),
      ),
    );

    if (!response.ok) {
      setLoadError(response.error.message);
      return undefined;
    }

    sequence.current = response.data.revision.sequence;
    const tree = response.data.state.chapters;

    for (const chapter of tree) {
      for (const scene of chapter.scenes) {
        saved.current.set(scene.id, scene.blocks);
      }
    }

    setChapters(tree);
    return tree;
  }, [novel.manuscriptId]);

  /** Une écriture dans la file ; renvoie le message d'erreur éventuel. */
  const commit = useCallback(
    (changes: readonly (BlockChange | TreeChange)[], message: string) => {
      const run = async (): Promise<string | undefined> => {
        for (let start = 0; start < changes.length; start += MAX_CHANGES) {
          const response = await saves.track(async () =>
            changedSchema.parse(
              await window.romanStudio.invoke('manuscripts:change', {
                ...mutation({
                  manuscriptId: novel.manuscriptId,
                  changes: changes.slice(start, start + MAX_CHANGES),
                  message,
                }),
                expectedRevision: sequence.current,
              }),
            ),
          );

          if (!response.ok) {
            // Repartir de l'état réellement enregistré.
            await read();
            return response.error.message;
          }

          sequence.current = response.data.revision.sequence;
        }

        return undefined;
      };

      const result = queue.current.then(run, run);
      queue.current = result.catch(() => undefined);
      return result;
    },
    [novel.manuscriptId, read],
  );

  /**
   * Enregistre le texte de la scène ouverte. Le contenu est lu tout de
   * suite (synchrone) ; l'écriture passe par la file.
   */
  const saveText = useCallback((): Promise<string | undefined> => {
    const current = sceneRef.current;
    const handle = editor.current;

    if (!dirtyRef.current || current === null || handle === null) {
      return queue.current.then(() => undefined);
    }

    const blocks = handle.blocks();
    const changes = diffBlocks(current, saved.current.get(current) ?? [], blocks);
    dirtyRef.current = false;
    setDirty(false);

    if (changes.length === 0) {
      return Promise.resolve(undefined);
    }

    return commit(changes, 'Texte de la scène').then((failure) => {
      if (failure === undefined) {
        saved.current.set(current, blocks);
      } else {
        dirtyRef.current = true;
        setDirty(true);
      }

      return failure;
    });
  }, [commit]);

  useEffect(() => {
    void read().then((tree) => {
      const first = tree?.flatMap((chapter) => chapter.scenes)[0];
      setSceneId(first?.id ?? null);
    });
  }, [read]);

  // Fermeture de l'application : le processus principal attend cette promesse.
  useEffect(() => {
    window.rsBeforeClose = async () => {
      await saveText();
    };
    return () => {
      delete window.rsBeforeClose;
    };
  }, [saveText]);

  // Changement d'atelier : l'éditeur existe encore pendant ce nettoyage.
  useLayoutEffect(
    () => () => {
      void saveText();
    },
    [saveText],
  );

  const structure = async (changes: TreeChange[], message: string, open?: string) => {
    setActionError(undefined);
    const textFailure = await saveText();
    const failure = textFailure ?? (await commit(changes, message));
    await read();

    if (failure !== undefined) {
      setActionError(failure);
    } else if (open !== undefined) {
      setSceneId(open);
    }

    return failure;
  };

  const addChapter = () => {
    const chapterId = crypto.randomUUID();
    const sceneIdNew = crypto.randomUUID();
    void structure(
      [
        { op: 'addChapter', chapterId, title: `Chapitre ${String((chapters?.length ?? 0) + 1)}` },
        { op: 'addScene', chapterId, sceneId: sceneIdNew, title: 'Scène 1' },
      ],
      'Nouveau chapitre',
      sceneIdNew,
    );
  };

  const addScene = (chapter: Chapter) => {
    const sceneIdNew = crypto.randomUUID();
    void structure(
      [
        {
          op: 'addScene',
          chapterId: chapter.id,
          sceneId: sceneIdNew,
          title: `Scène ${String(chapter.scenes.length + 1)}`,
        },
      ],
      'Nouvelle scène',
      sceneIdNew,
    );
  };

  const openScene = (target: Scene) => {
    if (target.id === sceneId) {
      return;
    }

    void saveText().then((failure) => {
      // Une scène non enregistrée n'est jamais quittée en silence.
      if (failure === undefined) {
        setSceneId(target.id);
      } else {
        setActionError(failure);
      }
    });
  };

  if (loadError !== undefined) {
    return <StatusMessage status={{ state: 'error', message: loadError }} />;
  }

  if (chapters === null) {
    return <StatusMessage status={{ state: 'loading', message: 'Ouverture du manuscrit…' }} />;
  }

  const located = chapters
    .flatMap((chapter) => chapter.scenes.map((scene) => ({ chapter, scene })))
    .find((entry) => entry.scene.id === sceneId);

  return (
    <div
      className="writing"
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
          event.preventDefault();
          void saveText().then((failure) => setActionError(failure));
        }
      }}
    >
      <nav className="writing__plan" aria-label="Plan du roman">
        {chapters.length === 0 ? (
          <p className="writing__empty">Commencez par créer un chapitre.</p>
        ) : (
          <ol className="writing__chapters">
            {chapters.map((chapter) => (
              <li key={chapter.id} className="writing__chapter" data-testid="chapter">
                <div className="writing__row">
                  <span className="writing__chapter-title">{sceneTitle(chapter)}</span>
                  <RenameDialog
                    what="le chapitre"
                    current={chapter.title}
                    onRename={(title) =>
                      structure(
                        [{ op: 'renameChapter', chapterId: chapter.id, title }],
                        'Chapitre renommé',
                      )
                    }
                  />
                </div>
                <ol className="writing__scenes">
                  {chapter.scenes.map((scene) => (
                    <li key={scene.id}>
                      <button
                        type="button"
                        className="writing__scene"
                        aria-current={scene.id === sceneId ? 'true' : undefined}
                        onClick={() => openScene(scene)}
                      >
                        {sceneTitle(scene)}
                      </button>
                    </li>
                  ))}
                </ol>
                <Button
                  variant="quiet"
                  className="writing__small"
                  aria-label={`Nouvelle scène dans ${sceneTitle(chapter)}`}
                  onClick={() => addScene(chapter)}
                >
                  + Nouvelle scène
                </Button>
              </li>
            ))}
          </ol>
        )}
        <Button variant="secondary" onClick={addChapter}>
          Nouveau chapitre
        </Button>
      </nav>

      <section className="writing__scene-panel" aria-label="Scène ouverte">
        {actionError === undefined ? null : (
          <StatusMessage status={{ state: 'error', message: actionError }} />
        )}
        {located === undefined ? (
          <p className="writing__empty">Choisissez ou créez une scène dans le plan.</p>
        ) : (
          <>
            <div className="writing__scene-header">
              <h2 data-testid="scene-title">{sceneTitle(located.scene)}</h2>
              <RenameDialog
                what="la scène"
                current={located.scene.title}
                onRename={(title) =>
                  structure(
                    [{ op: 'renameScene', sceneId: located.scene.id, title }],
                    'Scène renommée',
                  )
                }
              />
              <p className="writing__state" aria-live="polite" data-testid="text-state">
                {dirty ? 'Modifications non enregistrées (Ctrl+S)' : 'Texte enregistré'}
              </p>
            </div>
            <SceneEditor
              key={located.scene.id}
              blocks={saved.current.get(located.scene.id) ?? located.scene.blocks}
              label={`Texte de la scène ${sceneTitle(located.scene)}`}
              handle={editor}
              onChange={() => {
                if (!dirtyRef.current) {
                  dirtyRef.current = true;
                  setDirty(true);
                }
              }}
            />
          </>
        )}
      </section>
    </div>
  );
}

export function WritingPage({ novel }: { readonly novel: Novel | null }) {
  return (
    <>
      <h1>Écriture</h1>
      {novel === null ? (
        <p>Aucun roman ouvert : choisissez-en un dans la bibliothèque.</p>
      ) : (
        <>
          <p className="writing__novel">
            Roman ouvert : <strong data-testid="writing-title">{novel.title}</strong>
          </p>
          <Writer key={novel.manuscriptId} novel={novel} />
        </>
      )}
    </>
  );
}
