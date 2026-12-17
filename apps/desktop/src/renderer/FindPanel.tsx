import { useEffect, useRef, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

/**
 * Rechercher dans tout le roman (L07.04 ; REQ-FUN-033.01) et remplacer
 * cas par cas après prévisualisation (L07.05 ; REQ-FUN-033.04) : rien ne
 * change avant « Remplacer les occurrences cochées ».
 */

const occurrenceSchema = z.strictObject({
  id: z.string(),
  chapterId: z.string(),
  sceneId: z.string().optional(),
  blockId: z.string().optional(),
  kind: z.enum(['text', 'note', 'caption', 'chapterTitle', 'sceneTitle']),
  nth: z.number().int().nonnegative(),
  locked: z.boolean(),
  replaceable: z.boolean(),
  before: z.string(),
  match: z.string(),
  after: z.string(),
});

const findSchema = responseSchema(
  z.strictObject({
    sequence: z.number().int(),
    total: z.number().int().nonnegative(),
    scenes: z.number().int().nonnegative(),
    truncated: z.boolean(),
    occurrences: z.array(occurrenceSchema),
  }),
);

export type Occurrence = z.infer<typeof occurrenceSchema>;
type Found = z.infer<typeof findSchema>;

/** Demande de remplacement, exécutée par l'atelier (texte enregistré d'abord). */
export interface ReplaceRequest {
  readonly query: string;
  readonly matchCase: boolean;
  readonly replacement: string;
  readonly occurrenceIds: readonly string[];
  /** Révision prévisualisée : si le texte a changé depuis, le remplacement est refusé. */
  readonly sequence: number;
}

export type ReplaceOutcome =
  | {
      readonly ok: true;
      readonly replaced: number;
      readonly before: number;
      readonly after: number;
    }
  | { readonly ok: false; readonly message: string };

interface Outline {
  readonly id: string;
  readonly title: string;
  readonly scenes: readonly { readonly id: string; readonly title: string }[];
}

const KIND_LABELS: Readonly<Record<Occurrence['kind'], string | undefined>> = {
  text: undefined,
  note: 'note',
  caption: 'légende',
  chapterTitle: 'titre du chapitre',
  sceneTitle: 'titre de la scène',
};

const titled = (title: string) => (title.trim() === '' ? 'Sans titre' : title);
const count = (value: number, word: string) =>
  `${value.toLocaleString('fr-FR')} ${word}${value > 1 ? 's' : ''}`;

/** « 12 occurrences dans 5 scènes », « 1 occurrence », « Aucune occurrence ». */
export function summary(total: number, scenes: number): string {
  if (total === 0) {
    return 'Aucune occurrence.';
  }

  const occurrences = count(total, 'occurrence');
  return scenes === 0 ? `${occurrences}.` : `${occurrences} dans ${count(scenes, 'scène')}.`;
}

/** Libellé du bouton de confirmation : suppression dite clairement. */
export function confirmLabel(checked: number, replacement: string): string {
  const verb = replacement === '' ? 'Supprimer' : 'Remplacer';

  if (checked <= 1) {
    return `${verb} l’occurrence cochée`;
  }

  return `${verb} les ${checked.toLocaleString('fr-FR')} occurrences cochées`;
}

/** Pourquoi une occurrence ne peut pas être cochée ; undefined si elle le peut. */
export function blockedReason(occurrence: Occurrence): string | undefined {
  if (occurrence.locked) {
    return 'chapitre verrouillé';
  }

  return occurrence.replaceable ? undefined : 'contient un appel de note : à remplacer à la main';
}

interface Group {
  readonly key: string;
  readonly chapter: string;
  readonly scene: string | undefined;
  readonly items: Occurrence[];
}

/** Regroupe les occurrences par chapitre et par scène, dans l'ordre du roman. */
function groups(occurrences: readonly Occurrence[], outline: readonly Outline[]): Group[] {
  const chapters = new Map(outline.map((chapter) => [chapter.id, chapter]));
  const result: Group[] = [];

  for (const occurrence of occurrences) {
    const key = `${occurrence.chapterId}:${occurrence.sceneId ?? ''}`;
    const last = result.at(-1);

    if (last?.key === key) {
      last.items.push(occurrence);
      continue;
    }

    const chapter = chapters.get(occurrence.chapterId);
    const scene = chapter?.scenes.find((candidate) => candidate.id === occurrence.sceneId);
    result.push({
      key,
      chapter: titled(chapter?.title ?? ''),
      scene: occurrence.sceneId === undefined ? undefined : titled(scene?.title ?? ''),
      items: [occurrence],
    });
  }

  return result;
}

function Excerpt({
  occurrence,
  replacement,
}: {
  readonly occurrence: Occurrence;
  readonly replacement?: string | undefined;
}) {
  const kind = KIND_LABELS[occurrence.kind];
  return (
    <>
      {kind === undefined ? null : <span className="find__kind">{kind} : </span>}
      {occurrence.before}
      {replacement === undefined ? (
        <mark>{occurrence.match}</mark>
      ) : (
        <>
          <del>{occurrence.match}</del>
          {replacement === '' ? null : <ins>{replacement}</ins>}
        </>
      )}
      {occurrence.after}
    </>
  );
}

interface Search {
  readonly result: Found;
  readonly query: string;
  readonly matchCase: boolean;
  /** Défini : prévisualisation d'un remplacement par ce texte. */
  readonly replacement?: string;
}

export function FindPanel({
  manuscriptId,
  outline,
  focusSignal,
  beforeSearch,
  onGo,
  onReplace,
  onUndo,
  onClose,
}: {
  readonly manuscriptId: string;
  readonly outline: readonly Outline[];
  /** Change à chaque demande d'ouverture (Ctrl+Maj+F) : le champ prend le focus. */
  readonly focusSignal: number;
  /** Enregistre le texte en cours ; renvoie le message d'échec éventuel. */
  readonly beforeSearch: () => Promise<string | undefined>;
  readonly onGo: (occurrence: Occurrence, query: string, matchCase: boolean) => void;
  readonly onReplace: (request: ReplaceRequest) => Promise<ReplaceOutcome>;
  /** Restaure la révision d'avant le remplacement ; renvoie le message d'échec éventuel. */
  readonly onUndo: (before: number, after: number) => Promise<string | undefined>;
  readonly onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState<Search>();
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | undefined>(undefined);
  const [done, setDone] = useState<{ before: number; after: number }>();
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    field.current?.querySelector('input')?.focus();
  }, [focusSignal]);

  /** Recherche (ou prévisualisation) sur le texte tout juste enregistré. */
  const run = async (preview: boolean) => {
    if (query.trim() === '') {
      return;
    }

    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    setDone(undefined);
    setChecked(new Set());
    const failed = await beforeSearch();

    if (failed !== undefined) {
      setBusy(false);
      setSearch(undefined);
      setError(`Recherche impossible : le texte de la scène n’est pas enregistré. ${failed}`);
      return;
    }

    const result = findSchema.parse(
      await window.romanStudio.invoke(
        'manuscripts:find',
        request({ manuscriptId, query: query.trim(), matchCase }),
      ),
    );
    setBusy(false);
    setSearch({
      result,
      query: query.trim(),
      matchCase,
      ...(preview ? { replacement } : {}),
    });
  };

  const selectable =
    search?.result.ok === true
      ? search.result.data.occurrences.filter(
          (occurrence) => blockedReason(occurrence) === undefined,
        )
      : [];

  const replace = async () => {
    if (search?.result.ok !== true || search.replacement === undefined || checked.size === 0) {
      return;
    }

    setBusy(true);
    setError(undefined);
    const outcome = await onReplace({
      query: search.query,
      matchCase: search.matchCase,
      replacement: search.replacement,
      occurrenceIds: [...checked],
      sequence: search.result.data.sequence,
    });
    setBusy(false);

    if (!outcome.ok) {
      setError(outcome.message);
      return;
    }

    // Les résultats affichés ne correspondent plus au texte : ils sont retirés.
    setSearch(undefined);
    setChecked(new Set());
    setDone({ before: outcome.before, after: outcome.after });
    setNotice(
      `${count(outcome.replaced, 'occurrence')} remplacée${outcome.replaced > 1 ? 's' : ''}.`,
    );
  };

  const undo = async () => {
    if (done === undefined) {
      return;
    }

    setBusy(true);
    setError(undefined);
    const failed = await onUndo(done.before, done.after);
    setBusy(false);

    if (failed !== undefined) {
      setError(`Impossible d’annuler ce remplacement : ${failed}`);
      return;
    }

    setDone(undefined);
    setNotice('Remplacement annulé : le texte d’avant est rétabli.');
  };

  const result = search?.result;
  const previewing = search?.replacement !== undefined;

  return (
    <section className="find" aria-label="Rechercher dans le roman" data-testid="find-panel">
      <form
        className="find__form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void run(false);
        }}
      >
        <div ref={field} className="find__field">
          <TextField
            label="Rechercher dans le roman"
            type="search"
            value={query}
            maxLength={200}
            autoComplete="off"
            hint="Mots entiers, sans tenir compte des majuscules ni des accents."
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
              }
            }}
          />
        </div>
        <label className="find__option">
          <input
            type="checkbox"
            checked={matchCase}
            onChange={(event) => setMatchCase(event.target.checked)}
          />
          Respecter majuscules et accents
        </label>
        <Button type="submit" disabled={busy || query.trim() === ''}>
          Rechercher
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Fermer la recherche
        </Button>
        <div className="find__field">
          <TextField
            label="Remplacer par"
            value={replacement}
            maxLength={1000}
            autoComplete="off"
            hint="Laissé vide, les occurrences cochées seront supprimées."
            onChange={(event) => setReplacement(event.target.value.replace(/[\r\n\t]/gu, ' '))}
          />
        </div>
        <Button
          variant="secondary"
          disabled={busy || query.trim() === ''}
          onClick={() => void run(true)}
        >
          Prévisualiser le remplacement
        </Button>
      </form>

      <p className="find__summary" aria-live="polite" data-testid="find-summary">
        {busy
          ? 'Recherche…'
          : result?.ok === true
            ? `${summary(result.data.total, result.data.scenes)}${
                result.data.truncated
                  ? ` Les ${result.data.occurrences.length.toLocaleString('fr-FR')} premières sont affichées : précisez la recherche.`
                  : ''
              }${
                previewing && result.data.total > 0
                  ? ' Cochez celles à remplacer : rien ne change avant de confirmer.'
                  : ''
              }`
            : ''}
      </p>
      {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
      {result !== undefined && !result.ok ? (
        <StatusMessage status={{ state: 'error', message: result.error.message }} />
      ) : null}
      {notice === undefined ? null : (
        <div className="find__done" data-testid="replace-notice">
          <StatusMessage status={{ state: 'success', message: notice }} />
          {done === undefined ? null : (
            <Button variant="secondary" disabled={busy} onClick={() => void undo()}>
              Annuler ce remplacement
            </Button>
          )}
        </div>
      )}

      {previewing && result?.ok === true && result.data.occurrences.length > 0 ? (
        <div className="find__actions" role="group" aria-label="Choix des occurrences">
          <Button
            variant="quiet"
            disabled={selectable.length === 0}
            onClick={() => setChecked(new Set(selectable.map((occurrence) => occurrence.id)))}
          >
            Tout cocher
          </Button>
          <Button
            variant="quiet"
            disabled={checked.size === 0}
            onClick={() => setChecked(new Set())}
          >
            Tout décocher
          </Button>
          <Button disabled={busy || checked.size === 0} onClick={() => void replace()}>
            {confirmLabel(checked.size, search.replacement ?? '')}
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              setSearch(undefined);
              setChecked(new Set());
            }}
          >
            Annuler le remplacement
          </Button>
        </div>
      ) : null}

      {result?.ok === true && result.data.occurrences.length > 0 && search !== undefined ? (
        <ol className="find__groups" aria-label="Résultats">
          {groups(result.data.occurrences, outline).map((group) => (
            <li key={group.key} className="find__group">
              <h3 className="find__place">
                {group.chapter}
                {group.scene === undefined ? null : <> — {group.scene}</>}
              </h3>
              <ol className="find__results">
                {group.items.map((occurrence) => {
                  const reason = blockedReason(occurrence);
                  return (
                    <li key={occurrence.id}>
                      {search.replacement === undefined ? (
                        <button
                          type="button"
                          className="find__result"
                          data-testid="find-result"
                          onClick={() => onGo(occurrence, search.query, search.matchCase)}
                        >
                          <Excerpt occurrence={occurrence} />
                        </button>
                      ) : (
                        <label className="find__result find__choice" data-testid="replace-choice">
                          <input
                            type="checkbox"
                            checked={checked.has(occurrence.id)}
                            disabled={reason !== undefined}
                            onChange={(event) => {
                              const next = new Set(checked);

                              if (event.target.checked) {
                                next.add(occurrence.id);
                              } else {
                                next.delete(occurrence.id);
                              }

                              setChecked(next);
                            }}
                          />
                          <span>
                            <Excerpt occurrence={occurrence} replacement={search.replacement} />
                            {reason === undefined ? null : (
                              <span className="find__blocked"> ({reason})</span>
                            )}
                          </span>
                        </label>
                      )}
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
