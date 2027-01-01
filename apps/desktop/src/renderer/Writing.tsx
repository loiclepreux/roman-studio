import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  diffBlocks,
  SceneEditor,
  type BlockChange,
  type MediaServices,
  type EditorAnchor,
  type SceneBlock,
  type SceneEditorHandle,
} from '@roman-studio/editor';
import { anchorText, responseSchema, rsBlockSchema, type BlockNode } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import {
  annotationSchema,
  AnnotationsPanel,
  annotationsSchema,
  eventsSchema,
  type Annotation,
  type AnnotationEvent,
  type Comment,
  type Note,
} from './AnnotationsPanel.tsx';
import { leaveGuard, mutation, request, saves } from './api.ts';
import { ExportDialog } from './ExportDialog.tsx';
import { HistoryPanel } from './HistoryPanel.tsx';
import {
  FindPanel,
  type Occurrence,
  type ReplaceOutcome,
  type ReplaceRequest,
} from './FindPanel.tsx';
import type { Novel } from './library.ts';
import {
  mergeWithNext,
  moveSceneTo,
  nextScene,
  shiftScene,
  splitScene,
  STATUS_LABELS,
  type SceneStatus,
  type StructureChange,
} from './structure.ts';

/**
 * Atelier Écriture (L06.02 ; REQ-FUN-027.01, 027.02, 029.01, 029.03,
 * 029.04) : plan du roman (chapitres, scènes), une scène ouverte à la fois
 * dans l'éditeur. Enregistrement automatique (L06.03). Structure (L06.04) :
 * scinder, fusionner, déplacer des scènes, statuts, verrou de chapitre.
 */

const sceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  blocks: z.array(rsBlockSchema),
});

const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  locked: z.boolean().optional(),
  scenes: z.array(sceneSchema),
});

const snapshotSchema = responseSchema(
  z
    .object({
      revision: z.object({ sequence: z.number() }).loose(),
      state: z.object({ chapters: z.array(chapterSchema) }),
    })
    .loose(),
);

const importedSchema = responseSchema(z.object({ sha256: z.string() }).loose());
const chosenSchema = responseSchema(z.object({ token: z.string() }).loose());
const imageSchema = responseSchema(
  z.object({ dataUrl: z.string().startsWith('data:image/') }).loose(),
);

/**
 * Images d'un roman (L06.05) : choix par la fenêtre du système (jeton,
 * jamais de chemin), copie, rattachement au roman, puis affichage par
 * assets:read. Une image déjà lue n'est pas relue.
 */
function mediaServices(manuscriptId: string): MediaServices {
  const cache = new Map<string, Promise<string>>();

  return {
    async pickImage() {
      const chosen = chosenSchema.parse(
        await window.romanStudio.invoke('assets:choose', request({})),
      );

      if (!chosen.ok) {
        return chosen.error.code === 'CANCELLED' ? null : { error: chosen.error.message };
      }

      const imported = await saves.track(async () =>
        importedSchema.parse(
          await window.romanStudio.invoke('assets:import', mutation({ token: chosen.data.token })),
        ),
      );

      if (!imported.ok) {
        return { error: imported.error.message };
      }

      const linked = await saves.track(async () =>
        responseSchema(z.unknown()).parse(
          await window.romanStudio.invoke(
            'assets:link',
            mutation({ manuscriptId, sha256: imported.data.sha256 }),
          ),
        ),
      );

      return linked.ok ? { asset: imported.data.sha256 } : { error: linked.error.message };
    },
    imageSource(asset) {
      const known = cache.get(asset);

      if (known !== undefined) {
        return known;
      }

      const loading = window.romanStudio
        .invoke('assets:read', request({ manuscriptId, sha256: asset }))
        .then((response) => {
          const parsed = imageSchema.parse(response);

          if (!parsed.ok) {
            cache.delete(asset);
            throw new Error(parsed.error.message);
          }

          return parsed.data.dataUrl;
        });
      cache.set(asset, loading);
      return loading;
    },
  };
}

const changedSchema = responseSchema(
  z.object({ revision: z.object({ sequence: z.number() }).loose() }).loose(),
);

/** Réponse d'une commande d'annotation (L12.05). */
const annotatedSchema = responseSchema(
  z.object({ annotation: annotationSchema.optional(), deleted: z.boolean().optional() }).loose(),
);

/** Ancre publiée avec le texte : seuls les champs attendus par le domaine. */
const report = (anchor: EditorAnchor) => ({
  id: anchor.id,
  blockId: anchor.blockId,
  from: anchor.from,
  to: anchor.to,
  quote: anchor.quote,
  state: anchor.state,
});

/** Message quand la sélection ne peut pas être commentée (description L12, § 7.1). */
const SELECTION_MESSAGES = {
  empty: 'Sélectionnez d’abord, dans le texte, le passage à commenter.',
  paragraphs: 'Un commentaire porte sur un seul paragraphe : sélectionnez un passage plus court.',
} as const;

/** Remplacement prévisualisé (L07.05). */
const replacedSchema = responseSchema(
  z
    .object({
      revision: z.object({ sequence: z.number() }).loose(),
      replaced: z.number().int(),
      previousSequence: z.number().int(),
    })
    .loose(),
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
  | { readonly op: 'renameScene'; readonly sceneId: string; readonly title: string }
  | { readonly op: 'setSceneStatus'; readonly sceneId: string; readonly status: SceneStatus }
  | { readonly op: 'setChapterLock'; readonly chapterId: string; readonly locked: boolean }
  | StructureChange;

const sceneTitle = (scene: { readonly title: string }) =>
  scene.title.trim() === '' ? 'Sans titre' : scene.title;

/** Fenêtre « Renommer » d'un chapitre ou d'une scène. */
function RenameDialog({
  what,
  current,
  onRename,
  disabled = false,
}: {
  readonly what: 'le chapitre' | 'la scène';
  readonly current: string;
  readonly onRename: (title: string) => Promise<string | undefined>;
  readonly disabled?: boolean;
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
        <Button variant="quiet" className="writing__small" aria-label={label} disabled={disabled}>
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

/** Fenêtre « Déplacer vers… » : choix du chapitre d'arrivée (L06.04). */
function MoveDialog({
  scene,
  targets,
  disabled,
  onMove,
}: {
  readonly scene: string;
  readonly targets: readonly { readonly id: string; readonly title: string }[];
  readonly disabled: boolean;
  readonly onMove: (chapterId: string) => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setTarget(targets[0]?.id ?? '');
        setError(undefined);
      }}
      title={`Déplacer la scène « ${scene} »`}
      description="La scène est placée à la fin du chapitre choisi, avec tout son texte."
      closeLabel="Annuler"
      trigger={
        <Button
          variant="quiet"
          className="writing__small"
          disabled={disabled || targets.length === 0}
        >
          Déplacer vers…
        </Button>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void onMove(target).then((failure) => {
            if (failure === undefined) {
              setOpen(false);
            } else {
              setError(failure);
            }
          });
        }}
      >
        <div className="rs-field">
          <label className="rs-field__label" htmlFor="rs-move-target">
            Chapitre d’arrivée
          </label>
          <select
            id="rs-move-target"
            className="rs-field__input"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          >
            {targets.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {sceneTitle(chapter)}
              </option>
            ))}
          </select>
        </div>
        {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
        <Button type="submit">Déplacer</Button>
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

/** Délai de l'enregistrement automatique après la dernière frappe (décision L06). */
export const AUTOSAVE_DELAY_MS = 2000;

/** État du texte de la scène ouverte (REQ-FUN-027.04). */
type TextState =
  | { readonly kind: 'saved'; readonly at: string | null }
  | { readonly kind: 'pending' }
  | { readonly kind: 'saving' }
  | { readonly kind: 'error'; readonly message: string };

const clock = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function textLabel(state: TextState): string {
  switch (state.kind) {
    case 'saved':
      return state.at === null ? 'Texte enregistré' : `Enregistré à ${state.at}`;
    case 'pending':
      return 'Modifications en attente';
    case 'saving':
      return 'Enregistrement…';
    case 'error':
      return 'Texte non enregistré';
  }
}

function Writer({ novel }: { readonly novel: Novel }) {
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [text, setText] = useState<TextState>({ kind: 'saved', at: null });
  const [actionError, setActionError] = useState<string | undefined>(undefined);
  /** Recharge l'éditeur après une scission ou une fusion (texte déplacé). */
  const [epoch, setEpoch] = useState(0);
  const [media] = useState(() => mediaServices(novel.manuscriptId));
  /** Recherche dans le roman (L07.04). */
  const [findOpen, setFindOpen] = useState(false);
  /** Historique et instantanés (L08.01). */
  const [historyOpen, setHistoryOpen] = useState(false);
  /** Notes privées et commentaires (L12.05). */
  const [annotations, setAnnotations] = useState<readonly Annotation[] | null>(null);
  const [annotationsOpen, setAnnotationsOpen] = useState(false);
  const [annotationError, setAnnotationError] = useState<string | undefined>(undefined);
  const [annotationBusy, setAnnotationBusy] = useState(false);
  const [editingAnnotation, setEditingAnnotation] = useState<string | null>(null);
  /** « Commenter la sélection », appelé par le raccourci Ctrl + Maj + M. */
  const commentRef = useRef<() => void>(() => undefined);
  /** Passage commenté à montrer une fois sa scène ouverte. */
  const pendingAnchor = useRef<{ sceneId: string; annotationId: string } | undefined>(undefined);
  const [findFocus, setFindFocus] = useState(0);
  const [revealError, setRevealError] = useState<string | undefined>(undefined);
  const [revealTick, setRevealTick] = useState(0);
  const pendingReveal = useRef<
    | {
        sceneId: string;
        blockId: string | undefined;
        nth: number | undefined;
        query: string;
        matchCase: boolean;
      }
    | undefined
  >(undefined);

  const sequence = useRef(0);
  const editor = useRef<SceneEditorHandle>(null);
  /** Modifications pas encore prises par une écriture. */
  const dirtyRef = useRef(false);
  /** Compteur de modifications : une écriture réussie ne masque pas une frappe plus récente. */
  const edits = useRef(0);
  /** Dernier échec d'écriture du texte, effacé par une écriture réussie. */
  const failure = useRef<string | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Dernier contenu enregistré de chaque scène (référence des différences). */
  const saved = useRef(new Map<string, readonly SceneBlock[]>());
  /** File des écritures : une seule à la fois, dans l'ordre. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const sceneRef = useRef<string | null>(null);
  sceneRef.current = sceneId;
  const retryText = useRef<() => void>(() => undefined);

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

  /** Notes privées et commentaires du roman (L12.05). */
  const loadAnnotations = useCallback(async (): Promise<readonly Annotation[] | undefined> => {
    const response = annotationsSchema.parse(
      await window.romanStudio.invoke(
        'annotations:list',
        request({ manuscriptId: novel.manuscriptId }),
      ),
    );

    if (!response.ok) {
      setAnnotationError(response.error.message);
      setAnnotations((current) => current ?? []);
      return undefined;
    }

    setAnnotations(response.data.annotations);
    return response.data.annotations;
  }, [novel.manuscriptId]);

  /** Met une tâche dans la file des écritures. */
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(task, task);
    queue.current = result.catch(() => undefined);
    return result;
  }, []);

  /**
   * Écrit des modifications (à appeler depuis la file) ; renvoie le
   * message d'erreur éventuel. Le numéro de révision attendu est lu au
   * moment de l'écriture, jamais à l'avance.
   */
  const write = useCallback(
    async (
      changes: readonly (BlockChange | TreeChange)[],
      message: string,
      retry?: () => void,
      anchors?: readonly EditorAnchor[],
    ): Promise<string | undefined> => {
      for (let start = 0; start < changes.length; start += MAX_CHANGES) {
        // Positions des passages commentés : avec la dernière partie du
        // texte, dans la même révision (description L12, § 7.2).
        const last = start + MAX_CHANGES >= changes.length;
        const response = await saves.track(
          async () =>
            changedSchema.parse(
              await window.romanStudio.invoke('manuscripts:change', {
                ...mutation({
                  manuscriptId: novel.manuscriptId,
                  changes: changes.slice(start, start + MAX_CHANGES),
                  message,
                  ...(last && anchors !== undefined && anchors.length > 0
                    ? { anchors: anchors.map(report) }
                    : {}),
                }),
                expectedRevision: sequence.current,
              }),
            ),
          retry,
        );

        if (!response.ok) {
          // Repartir de l'état réellement enregistré.
          await read();
          return response.error.message;
        }

        sequence.current = response.data.revision.sequence;
      }

      return undefined;
    },
    [novel.manuscriptId, read],
  );

  const commit = useCallback(
    (changes: readonly TreeChange[], message: string) => enqueue(() => write(changes, message)),
    [enqueue, write],
  );

  /**
   * Enregistre le texte de la scène ouverte (REQ-FUN-027.03). Le contenu
   * est lu tout de suite ; les différences sont calculées dans la file,
   * par rapport au dernier état réellement enregistré.
   */
  const saveText = useCallback((): Promise<string | undefined> => {
    clearTimeout(timer.current);
    const current = sceneRef.current;
    const handle = editor.current;

    if (!dirtyRef.current || current === null || handle === null) {
      return queue.current.then(() => failure.current);
    }

    const blocks = handle.blocks();
    const anchors = handle.anchors();
    const version = edits.current;
    dirtyRef.current = false;
    setText({ kind: 'saving' });

    return enqueue(async () => {
      const changes = diffBlocks(current, saved.current.get(current) ?? [], blocks);
      const outcome =
        changes.length === 0
          ? undefined
          : await write(changes, 'Texte de la scène', () => retryText.current(), anchors);

      if (outcome === undefined) {
        saved.current.set(current, blocks);

        if (changes.length > 0 && anchors.length > 0) {
          await loadAnnotations();
        }
      }

      return outcome;
    }).then((outcome) => {
      failure.current = outcome;

      if (outcome !== undefined) {
        // Rien n'est perdu : le texte reste affiché et sera réenvoyé.
        dirtyRef.current = true;
        setText({ kind: 'error', message: outcome });
      } else if (edits.current === version && !dirtyRef.current) {
        setText({ kind: 'saved', at: clock() });
      } else {
        setText({ kind: 'pending' });
      }

      return outcome;
    });
  }, [enqueue, write, loadAnnotations]);

  retryText.current = () => {
    dirtyRef.current = true;
    void saveText();
  };

  const changed = () => {
    edits.current += 1;
    dirtyRef.current = true;
    setText((state) => (state.kind === 'error' ? state : { kind: 'pending' }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void saveText();
    }, AUTOSAVE_DELAY_MS);
  };

  useEffect(() => {
    void read().then((tree) => {
      const first = tree?.flatMap((chapter) => chapter.scenes)[0];
      setSceneId(first?.id ?? null);
    });
    void loadAnnotations();
  }, [read, loadAnnotations]);

  // Fermeture de l'application : le processus principal attend cette promesse.
  useEffect(() => {
    window.rsBeforeClose = async () => {
      await saveText();
    };
    leaveGuard.blocked = () =>
      failure.current === undefined
        ? undefined
        : 'Le texte de la scène n’est pas enregistré : réessayez avant de quitter l’atelier.';
    return () => {
      delete window.rsBeforeClose;
      leaveGuard.blocked = () => undefined;
    };
  }, [saveText]);

  // Ctrl+Maj+F, n'importe où dans l'atelier : la recherche s'ouvre, son champ prend le focus.
  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        !event.altKey &&
        !event.getModifierState('AltGraph') &&
        event.code === 'KeyF'
      ) {
        event.preventDefault();
        event.stopPropagation();
        setFindOpen(true);
        setFindFocus((value) => value + 1);
      }
    };
    document.addEventListener('keydown', open, true);
    return () => document.removeEventListener('keydown', open, true);
  }, []);

  // Ctrl+Maj+M, n'importe où dans l'atelier : commenter la sélection (L12.05).
  useEffect(() => {
    const comment = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        !event.altKey &&
        !event.getModifierState('AltGraph') &&
        event.code === 'KeyM'
      ) {
        event.preventDefault();
        event.stopPropagation();
        commentRef.current();
      }
    };
    document.addEventListener('keydown', comment, true);
    return () => document.removeEventListener('keydown', comment, true);
  }, []);

  // Passage demandé depuis la recherche : montré une fois la scène ouverte.
  useEffect(() => {
    const pending = pendingReveal.current;

    if (pending === undefined || pending.sceneId !== sceneId || editor.current === null) {
      return;
    }

    pendingReveal.current = undefined;

    if (pending.blockId === undefined) {
      return;
    }

    const shown = editor.current.reveal({
      blockId: pending.blockId,
      query: pending.query,
      matchCase: pending.matchCase,
      ...(pending.nth === undefined ? {} : { nth: pending.nth }),
    });

    if (!shown) {
      setRevealError('Passage introuvable : le texte a changé depuis la recherche. Relancez-la.');
    }
  }, [sceneId, epoch, revealTick]);

  // « Aller au passage » vers une autre scène : montré une fois celle-ci ouverte.
  useEffect(() => {
    const pending = pendingAnchor.current;

    if (pending === undefined || pending.sceneId !== sceneId || editor.current === null) {
      return;
    }

    pendingAnchor.current = undefined;

    if (!editor.current.revealAnchor(pending.annotationId)) {
      setAnnotationError('Passage introuvable : il a changé depuis. Voyez l’état du commentaire.');
    }
  }, [sceneId, epoch, annotations]);

  // Changement d'atelier : l'éditeur existe encore pendant ce nettoyage.
  useLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      void saveText();
    },
    [saveText],
  );

  /** Plan à jour : chaque scène avec son dernier texte enregistré. */
  const current = (): Chapter[] =>
    (chapters ?? []).map((chapter) => ({
      ...chapter,
      scenes: chapter.scenes.map((scene) => ({
        ...scene,
        blocks: [...(saved.current.get(scene.id) ?? scene.blocks)] as Scene['blocks'],
      })),
    }));

  /**
   * Modification de structure : le texte en cours est d'abord enregistré,
   * puis les modifications sont calculées sur l'état à jour (une fonction
   * peut renvoyer un message au lieu de modifications).
   */
  const structure = async (
    changes: readonly TreeChange[] | (() => readonly TreeChange[] | string),
    message: string,
    open?: string,
  ) => {
    setActionError(undefined);
    const textFailed = await saveText();

    // Le message d'échec du texte est déjà affiché au-dessus de la scène.
    if (textFailed !== undefined) {
      return textFailed;
    }

    const list = typeof changes === 'function' ? changes() : changes;

    if (typeof list === 'string') {
      setActionError(list);
      return list;
    }

    const failed = await commit(list, message);
    await read();
    await loadAnnotations();

    if (failed !== undefined) {
      setActionError(failed);
    } else {
      setEpoch((value) => value + 1);

      if (open !== undefined) {
        setSceneId(open);
        setText({ kind: 'saved', at: null });
      }
    }

    return failed;
  };

  const split = (sceneIdToSplit: string) => {
    const from = editor.current?.currentBlockId() ?? null;
    const created = crypto.randomUUID();
    void structure(
      () =>
        (from === null ? undefined : splitScene(current(), sceneIdToSplit, from, created)) ??
        'Placez le curseur dans un paragraphe après le premier : la scène est scindée avant ce paragraphe.',
      'Scène scindée',
      created,
    );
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

    void saveText().then((failed) => {
      // Une scène non enregistrée n'est jamais quittée en silence.
      if (failed === undefined) {
        setSceneId(target.id);
        setText({ kind: 'saved', at: null });
      }
    });
  };

  /**
   * Remplacement confirmé (L07.05) : le texte en cours est enregistré, puis
   * le remplacement est fait par le domaine, en une révision ; la scène
   * ouverte est rechargée. Refusé si le texte a changé depuis l'aperçu.
   */
  const replaceText = async (wanted: ReplaceRequest): Promise<ReplaceOutcome> => {
    const failed = await saveText();

    if (failed !== undefined) {
      return { ok: false, message: failed };
    }

    return enqueue(async () => {
      const response = await saves.track(async () =>
        replacedSchema.parse(
          await window.romanStudio.invoke('manuscripts:replace', {
            ...mutation({
              manuscriptId: novel.manuscriptId,
              query: wanted.query,
              matchCase: wanted.matchCase,
              replacement: wanted.replacement,
              occurrenceIds: wanted.occurrenceIds,
            }),
            expectedRevision: wanted.sequence,
          }),
        ),
      );

      if (!response.ok) {
        return { ok: false as const, message: response.error.message };
      }

      sequence.current = response.data.revision.sequence;
      await read();
      await loadAnnotations();
      setEpoch((value) => value + 1);
      return {
        ok: true as const,
        replaced: response.data.replaced,
        before: response.data.previousSequence,
        after: response.data.revision.sequence,
      };
    });
  };

  /** « Annuler ce remplacement » : la révision d'avant est rétablie, si rien n'a changé depuis. */
  const undoReplace = async (before: number, after: number): Promise<string | undefined> => {
    const failed = await saveText();

    if (failed !== undefined) {
      return failed;
    }

    return enqueue(async () => {
      const response = await saves.track(async () =>
        changedSchema.parse(
          await window.romanStudio.invoke('manuscripts:restore', {
            ...mutation({
              manuscriptId: novel.manuscriptId,
              sequence: before,
              message: 'Remplacement annulé',
            }),
            expectedRevision: after,
          }),
        ),
      );

      if (!response.ok) {
        return response.error.code === 'CONFLICT'
          ? 'le texte a été modifié depuis le remplacement.'
          : response.error.message;
      }

      sequence.current = response.data.revision.sequence;
      await read();
      await loadAnnotations();
      setEpoch((value) => value + 1);
      return undefined;
    });
  };

  /** Historique (L08.01) : le texte en cours est enregistré, la version actuelle est rendue. */
  const prepareHistory = useCallback(async (): Promise<
    { sequence: number } | { failed: string }
  > => {
    const failed = await saveText();
    return failed === undefined ? { sequence: sequence.current } : { failed };
  }, [saveText]);

  /** Restaurer une version : nouvelle version, refusée si le texte a changé entre-temps. */
  const restoreVersion = async (target: number): Promise<string | undefined> => {
    const failed = await saveText();

    if (failed !== undefined) {
      return failed;
    }

    return enqueue(async () => {
      const response = await saves.track(async () =>
        changedSchema.parse(
          await window.romanStudio.invoke('manuscripts:restore', {
            ...mutation({ manuscriptId: novel.manuscriptId, sequence: target }),
            expectedRevision: sequence.current,
          }),
        ),
      );

      if (!response.ok) {
        return response.error.code === 'CONFLICT'
          ? 'Le texte a changé entre-temps : actualisez l’historique, puis recommencez.'
          : response.error.message;
      }

      sequence.current = response.data.revision.sequence;
      await read();
      await loadAnnotations();
      setEpoch((value) => value + 1);
      return undefined;
    });
  };

  /** Aller au passage trouvé : la scène est ouverte (texte enregistré d'abord). */
  const goTo = (occurrence: Occurrence, query: string, matchCase: boolean) => {
    const chapter = chapters?.find((candidate) => candidate.id === occurrence.chapterId);
    const target = occurrence.sceneId ?? chapter?.scenes[0]?.id;
    setRevealError(undefined);

    if (target === undefined) {
      setRevealError('Ce chapitre ne contient encore aucune scène.');
      return;
    }

    pendingReveal.current = {
      sceneId: target,
      blockId: occurrence.blockId,
      nth: occurrence.kind === 'text' ? occurrence.nth : undefined,
      query,
      matchCase,
    };

    if (target === sceneId) {
      setRevealTick((value) => value + 1);
      return;
    }

    void saveText().then((failed) => {
      if (failed === undefined) {
        setSceneId(target);
        setText({ kind: 'saved', at: null });
      } else {
        pendingReveal.current = undefined;
      }
    });
  };

  /**
   * Commande d'annotation (L12.05) : dans la file des écritures, suivie par
   * la barre d'état ; la liste est relue ensuite. Renvoie l'annotation
   * créée ou modifiée, ou le message d'échec.
   */
  const annotate = async (
    command: string,
    payload: Record<string, unknown>,
  ): Promise<{ annotation?: Annotation } | { failed: string }> => {
    setAnnotationError(undefined);
    setAnnotationBusy(true);

    try {
      return await enqueue(async () => {
        const response = await saves.track(async () =>
          annotatedSchema.parse(await window.romanStudio.invoke(command, mutation(payload))),
        );
        await loadAnnotations();

        if (!response.ok) {
          setAnnotationError(response.error.message);
          return { failed: response.error.message };
        }

        return response.data.annotation === undefined
          ? {}
          : { annotation: response.data.annotation };
      });
    } finally {
      setAnnotationBusy(false);
    }
  };

  /** Texte enregistré avant toute annotation : le passage est vérifié sur la version publiée. */
  const savedFirst = async (): Promise<boolean> => {
    const failed = await saveText();

    if (failed !== undefined) {
      setAnnotationError(`Le texte n’est pas enregistré : ${failed}`);
      return false;
    }

    return true;
  };

  const addNote = async () => {
    if (sceneId === null) {
      return;
    }

    setAnnotationsOpen(true);
    const result = await annotate('annotations:createNote', {
      manuscriptId: novel.manuscriptId,
      sceneId,
      body: '',
    });

    if ('annotation' in result && result.annotation !== undefined) {
      setEditingAnnotation(result.annotation.id);
    }
  };

  /** Passage sélectionné, ou message ; le panneau s'ouvre dans les deux cas. */
  const selectedPassage = () => {
    setAnnotationsOpen(true);
    const selection = editor.current?.selectionAnchor() ?? { ok: false, reason: 'empty' as const };

    if (!selection.ok) {
      setAnnotationError(SELECTION_MESSAGES[selection.reason]);
      return undefined;
    }

    return selection;
  };

  const commentSelection = async () => {
    const selection = selectedPassage();

    if (selection === undefined || !(await savedFirst())) {
      return;
    }

    const { blockId, from, to, quote } = selection;
    const result = await annotate('annotations:createComment', {
      manuscriptId: novel.manuscriptId,
      blockId,
      from,
      to,
      quote,
      body: '',
    });

    if ('annotation' in result && result.annotation !== undefined) {
      editor.current?.addAnchor({
        id: result.annotation.id,
        blockId,
        from,
        to,
        quote,
        state: 'attached',
      });
      setEditingAnnotation(result.annotation.id);
    }
  };

  commentRef.current = () => void commentSelection();

  const saveBody = async (annotationId: string, body: string) => {
    const result = await annotate('annotations:edit', { annotationId, body });
    return 'failed' in result ? result.failed : undefined;
  };

  const setStatus = async (annotationId: string, status: Comment['status']) => {
    const result = await annotate('annotations:setStatus', { annotationId, status });

    if (!('failed' in result)) {
      editor.current?.setAnchorQuiet(annotationId, status === 'resolved');
    }
  };

  /** Scène de chaque bloc, d'après le dernier texte enregistré. */
  const blockScenes = new Map<string, string>();

  for (const scene of (chapters ?? []).flatMap((chapter) => chapter.scenes)) {
    for (const block of saved.current.get(scene.id) ?? scene.blocks) {
      blockScenes.set(block.id, scene.id);
    }
  }

  const goToComment = (comment: Comment) => {
    setAnnotationError(undefined);
    const target = blockScenes.get(comment.anchor.blockId);

    if (target === undefined) {
      setAnnotationError('Passage introuvable dans le roman.');
      return;
    }

    if (target === sceneId) {
      if (editor.current?.revealAnchor(comment.id) !== true) {
        setAnnotationError(
          'Passage introuvable : il a changé depuis. Voyez l’état du commentaire.',
        );
      }

      return;
    }

    pendingAnchor.current = { sceneId: target, annotationId: comment.id };
    void saveText().then((failed) => {
      if (failed === undefined) {
        setSceneId(target);
        setText({ kind: 'saved', at: null });
      } else {
        pendingAnchor.current = undefined;
      }
    });
  };

  /** Nouvelle ancre suivie par l'éditeur, si son passage est dans la scène ouverte. */
  const follow = (comment: Comment) => {
    editor.current?.removeAnchor(comment.id);

    if (blockScenes.get(comment.anchor.blockId) === sceneId) {
      editor.current?.addAnchor({
        id: comment.id,
        blockId: comment.anchor.blockId,
        from: comment.anchor.from,
        to: comment.anchor.to,
        quote: comment.anchor.quote,
        state: comment.anchor.state,
        quiet: comment.status === 'resolved',
      });
    }
  };

  const reattach = async (comment: Comment) => {
    const selection = selectedPassage();

    if (selection === undefined || !(await savedFirst())) {
      return;
    }

    const { blockId, from, to, quote } = selection;
    const result = await annotate('annotations:reattach', {
      annotationId: comment.id,
      blockId,
      from,
      to,
      quote,
      reason: 'reattached',
    });

    if ('annotation' in result && result.annotation?.kind === 'comment') {
      follow(result.annotation);
    }
  };

  /** Texte actuel d'un passage, d'après le dernier texte enregistré. */
  const currentText = (anchor: Comment['anchor']): string | undefined => {
    const scene = blockScenes.get(anchor.blockId);
    const node = (scene === undefined ? [] : (saved.current.get(scene) ?? [])).find(
      (block) => block.id === anchor.blockId,
    )?.node as BlockNode | undefined;
    return node === undefined ? undefined : anchorText(node).slice(anchor.from, anchor.to);
  };

  /** « Garder le nouveau texte » : le texte actuel du passage devient la citation. */
  const keepText = async (comment: Comment) => {
    if (!(await savedFirst())) {
      return;
    }

    const fresh = (await loadAnnotations())?.find((candidate) => candidate.id === comment.id);
    const anchor = fresh?.kind === 'comment' ? fresh.anchor : undefined;
    const quote = anchor === undefined ? '' : (currentText(anchor) ?? '');

    if (anchor === undefined || anchor.state !== 'stale' || quote.trim() === '') {
      setAnnotationError('Le passage n’est plus là : rattachez le commentaire à une sélection.');
      return;
    }

    const result = await annotate('annotations:reattach', {
      annotationId: comment.id,
      blockId: anchor.blockId,
      from: anchor.from,
      to: anchor.to,
      quote,
      reason: 'quote_accepted',
    });

    if ('annotation' in result && result.annotation?.kind === 'comment') {
      follow(result.annotation);
    }
  };

  const moveNote = async (note: Note) => {
    if (sceneId !== null) {
      await annotate('annotations:moveNote', { annotationId: note.id, sceneId });
    }
  };

  const deleteAnnotation = async (annotationId: string) => {
    const result = await annotate('annotations:delete', { annotationId });

    if ('failed' in result) {
      return result.failed;
    }

    editor.current?.removeAnchor(annotationId);
    return undefined;
  };

  const loadEvents = async (annotationId: string): Promise<readonly AnnotationEvent[] | string> => {
    const response = eventsSchema.parse(
      await window.romanStudio.invoke('annotations:events', request({ annotationId })),
    );
    return response.ok ? response.data.events : response.error.message;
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
  const locked = located?.chapter.locked === true;
  const sceneBlocks = new Set(
    located === undefined
      ? []
      : (saved.current.get(located.scene.id) ?? located.scene.blocks).map((block) => block.id),
  );
  const openHere = (annotations ?? []).filter(
    (annotation) =>
      annotation.kind === 'comment' &&
      annotation.status === 'open' &&
      sceneBlocks.has(annotation.anchor.blockId),
  ).length;
  /** Passages commentés de la scène, aux positions enregistrées (lus à l'ouverture). */
  const sceneAnchors: EditorAnchor[] = (annotations ?? []).flatMap((annotation) =>
    annotation.kind === 'comment' && sceneBlocks.has(annotation.anchor.blockId)
      ? [
          {
            id: annotation.id,
            blockId: annotation.anchor.blockId,
            from: annotation.anchor.from,
            to: annotation.anchor.to,
            quote: annotation.anchor.quote,
            state: annotation.anchor.state,
            quiet: annotation.status === 'resolved',
          },
        ]
      : [],
  );

  return (
    <>
      <div className="writing__tools">
        <Button
          variant={findOpen ? 'secondary' : 'quiet'}
          aria-expanded={findOpen}
          aria-keyshortcuts="Control+Shift+F"
          title="Rechercher dans le roman (Ctrl + Maj + F)"
          onClick={() => {
            setFindOpen((open) => !open);
            setFindFocus((value) => value + 1);
          }}
        >
          Rechercher dans le roman
        </Button>
        <Button
          variant={historyOpen ? 'secondary' : 'quiet'}
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen((open) => !open)}
        >
          Historique
        </Button>
        <Button
          variant={annotationsOpen ? 'secondary' : 'quiet'}
          aria-expanded={annotationsOpen}
          aria-label={`Annotations, ${String(openHere)} commentaire${openHere > 1 ? 's' : ''} ouvert${openHere > 1 ? 's' : ''} dans la scène`}
          onClick={() => setAnnotationsOpen((open) => !open)}
        >
          Annotations ({String(openHere)})
        </Button>
        <ExportDialog manuscriptId={novel.manuscriptId} beforeExport={saveText} />
      </div>
      {historyOpen ? (
        <HistoryPanel
          manuscriptId={novel.manuscriptId}
          prepare={prepareHistory}
          onRestore={restoreVersion}
          onClose={() => setHistoryOpen(false)}
        />
      ) : null}
      {findOpen ? (
        <FindPanel
          manuscriptId={novel.manuscriptId}
          outline={chapters}
          focusSignal={findFocus}
          beforeSearch={saveText}
          onGo={goTo}
          onReplace={replaceText}
          onUndo={undoReplace}
          onClose={() => setFindOpen(false)}
        />
      ) : null}
      {revealError === undefined ? null : (
        <StatusMessage status={{ state: 'error', message: revealError }} />
      )}
      <div
        className={annotationsOpen ? 'writing writing--annotations' : 'writing'}
        onKeyDownCapture={(event) => {
          if (
            (event.ctrlKey || event.metaKey) &&
            event.shiftKey &&
            !event.altKey &&
            event.key === 'Enter' &&
            located !== undefined &&
            located.chapter.locked !== true
          ) {
            event.preventDefault();
            event.stopPropagation();
            split(located.scene.id);
          }
        }}
        onKeyDown={(event) => {
          if (
            (event.ctrlKey || event.metaKey) &&
            !event.altKey &&
            event.key.toLowerCase() === 's'
          ) {
            event.preventDefault();
            void saveText();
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
                    {chapter.locked === true ? (
                      <span className="writing__badge" data-testid="chapter-locked">
                        Verrouillé
                      </span>
                    ) : null}
                  </div>
                  <div className="writing__row writing__row--actions">
                    <Button
                      variant="quiet"
                      className="writing__small"
                      aria-label={`${chapter.locked === true ? 'Déverrouiller' : 'Verrouiller'} le chapitre ${sceneTitle(chapter)}`}
                      onClick={() =>
                        void structure(
                          [
                            {
                              op: 'setChapterLock',
                              chapterId: chapter.id,
                              locked: chapter.locked !== true,
                            },
                          ],
                          chapter.locked === true ? 'Chapitre déverrouillé' : 'Chapitre verrouillé',
                        )
                      }
                    >
                      {chapter.locked === true ? 'Déverrouiller' : 'Verrouiller'}
                    </Button>
                    <RenameDialog
                      what="le chapitre"
                      disabled={chapter.locked === true}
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
                      <li key={scene.id} className="writing__scene-item">
                        <button
                          type="button"
                          className="writing__scene"
                          aria-current={scene.id === sceneId ? 'true' : undefined}
                          onClick={() => openScene(scene)}
                        >
                          {sceneTitle(scene)}
                        </button>
                        <span className="writing__status" data-testid="scene-status">
                          {STATUS_LABELS[scene.status as SceneStatus]}
                        </span>
                      </li>
                    ))}
                  </ol>
                  <Button
                    variant="quiet"
                    className="writing__small"
                    aria-label={`Nouvelle scène dans ${sceneTitle(chapter)}`}
                    disabled={chapter.locked === true}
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
          {text.kind === 'error' ? (
            <div data-testid="text-error">
              <StatusMessage
                status={{
                  state: 'error',
                  message: `Échec de l’enregistrement. ${text.message} Votre texte est toujours affiché.`,
                  onRetry: () => retryText.current(),
                }}
              />
            </div>
          ) : null}
          {located === undefined ? (
            <p className="writing__empty">Choisissez ou créez une scène dans le plan.</p>
          ) : (
            <>
              <div className="writing__scene-header">
                <h2 data-testid="scene-title">{sceneTitle(located.scene)}</h2>
                <RenameDialog
                  what="la scène"
                  disabled={locked}
                  current={located.scene.title}
                  onRename={(title) =>
                    structure(
                      [{ op: 'renameScene', sceneId: located.scene.id, title }],
                      'Scène renommée',
                    )
                  }
                />
                <div className="rs-field writing__status-field">
                  <label className="rs-field__label" htmlFor="rs-scene-status">
                    Statut
                  </label>
                  <select
                    id="rs-scene-status"
                    className="rs-field__input"
                    value={located.scene.status}
                    disabled={locked}
                    onChange={(event) =>
                      void structure(
                        [
                          {
                            op: 'setSceneStatus',
                            sceneId: located.scene.id,
                            status: event.target.value as SceneStatus,
                          },
                        ],
                        'Statut de la scène',
                      )
                    }
                  >
                    {(Object.keys(STATUS_LABELS) as SceneStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
                <p
                  className="writing__state"
                  aria-live="polite"
                  data-testid="text-state"
                  data-state={text.kind}
                >
                  {textLabel(text)}
                </p>
              </div>
              <div className="writing__structure" role="group" aria-label="Structure de la scène">
                <Button
                  variant="quiet"
                  className="writing__small"
                  aria-keyshortcuts="Control+Shift+Enter"
                  title="Scinder ici (Ctrl + Maj + Entrée)"
                  disabled={locked}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => split(located.scene.id)}
                >
                  Scinder ici
                </Button>
                <Button
                  variant="quiet"
                  className="writing__small"
                  disabled={locked || nextScene(chapters, located.scene.id) === undefined}
                  onClick={() =>
                    void structure(
                      () =>
                        mergeWithNext(current(), located.scene.id) ??
                        'Aucune scène suivante dans ce chapitre.',
                      'Scènes fusionnées',
                    )
                  }
                >
                  Fusionner avec la suivante
                </Button>
                <Button
                  variant="quiet"
                  className="writing__small"
                  disabled={locked || shiftScene(chapters, located.scene.id, -1) === undefined}
                  onClick={() =>
                    void structure(
                      shiftScene(chapters, located.scene.id, -1) ?? [],
                      'Scène déplacée',
                    )
                  }
                >
                  Monter la scène
                </Button>
                <Button
                  variant="quiet"
                  className="writing__small"
                  disabled={locked || shiftScene(chapters, located.scene.id, 1) === undefined}
                  onClick={() =>
                    void structure(
                      shiftScene(chapters, located.scene.id, 1) ?? [],
                      'Scène déplacée',
                    )
                  }
                >
                  Descendre la scène
                </Button>
                <MoveDialog
                  scene={sceneTitle(located.scene)}
                  disabled={locked}
                  targets={chapters.filter(
                    (chapter) => chapter.id !== located.chapter.id && chapter.locked !== true,
                  )}
                  onMove={(chapterId) =>
                    structure(
                      () =>
                        moveSceneTo(current(), located.scene.id, chapterId) ??
                        'Choisissez un autre chapitre.',
                      'Scène déplacée',
                    )
                  }
                />
              </div>
              {locked ? (
                <p className="writing__locked" role="note" data-testid="locked-note">
                  Chapitre verrouillé : le texte est en lecture seule. Déverrouillez le chapitre
                  dans le plan pour le modifier.
                </p>
              ) : null}
              {annotations === null ? (
                <StatusMessage
                  status={{ state: 'loading', message: 'Ouverture des annotations…' }}
                />
              ) : (
                <SceneEditor
                  key={`${located.scene.id}:${String(epoch)}`}
                  editable={!locked}
                  media={media}
                  blocks={saved.current.get(located.scene.id) ?? located.scene.blocks}
                  anchors={sceneAnchors}
                  label={`Texte de la scène ${sceneTitle(located.scene)}`}
                  handle={editor}
                  onChange={changed}
                />
              )}
            </>
          )}
        </section>
        {annotationsOpen ? (
          <AnnotationsPanel
            scene={
              located === undefined
                ? null
                : { id: located.scene.id, title: sceneTitle(located.scene) }
            }
            sceneBlocks={sceneBlocks}
            scenes={
              new Map(
                chapters.flatMap((chapter) =>
                  chapter.scenes.map((scene) => [scene.id, sceneTitle(scene)] as const),
                ),
              )
            }
            blockScenes={blockScenes}
            annotations={annotations ?? []}
            editing={editingAnnotation}
            onEditing={setEditingAnnotation}
            error={annotationError}
            busy={annotationBusy}
            onClose={() => setAnnotationsOpen(false)}
            onAddNote={() => void addNote()}
            onComment={() => void commentSelection()}
            onSaveBody={saveBody}
            onStatus={(id, status) => void setStatus(id, status)}
            onGo={goToComment}
            onReattach={(comment) => void reattach(comment)}
            onKeepText={(comment) => void keepText(comment)}
            onMoveNote={(note) => void moveNote(note)}
            onDelete={deleteAnnotation}
            loadEvents={loadEvents}
            currentText={(comment) => currentText(comment.anchor)}
          />
        ) : null}
      </div>
    </>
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
