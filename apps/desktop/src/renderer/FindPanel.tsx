import { useEffect, useRef, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

/**
 * Rechercher dans tout le roman (L07.04 ; REQ-FUN-033.01) : mots entiers,
 * sans tenir compte des majuscules ni des accents (sauf si demandé),
 * résultats par chapitre et par scène, un clic mène au passage.
 */

const occurrenceSchema = z.strictObject({
  chapterId: z.string(),
  sceneId: z.string().optional(),
  blockId: z.string().optional(),
  kind: z.enum(['text', 'note', 'caption', 'chapterTitle', 'sceneTitle']),
  nth: z.number().int().nonnegative(),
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

/** « 12 occurrences dans 5 scènes », « 1 occurrence », « Aucune occurrence ». */
export function summary(total: number, scenes: number): string {
  if (total === 0) {
    return 'Aucune occurrence.';
  }

  const occurrences = `${total.toLocaleString('fr-FR')} occurrence${total > 1 ? 's' : ''}`;
  return scenes === 0
    ? `${occurrences}.`
    : `${occurrences} dans ${scenes.toLocaleString('fr-FR')} scène${scenes > 1 ? 's' : ''}.`;
}

interface Group {
  readonly key: string;
  readonly chapter: string;
  readonly scene: string | undefined;
  readonly items: { readonly occurrence: Occurrence; readonly index: number }[];
}

/** Regroupe les occurrences par chapitre et par scène, dans l'ordre du roman. */
function groups(occurrences: readonly Occurrence[], outline: readonly Outline[]): Group[] {
  const chapters = new Map(outline.map((chapter) => [chapter.id, chapter]));
  const result: Group[] = [];

  occurrences.forEach((occurrence, index) => {
    const key = `${occurrence.chapterId}:${occurrence.sceneId ?? ''}`;
    const last = result.at(-1);

    if (last?.key === key) {
      last.items.push({ occurrence, index });
      return;
    }

    const chapter = chapters.get(occurrence.chapterId);
    const scene = chapter?.scenes.find((candidate) => candidate.id === occurrence.sceneId);
    result.push({
      key,
      chapter: titled(chapter?.title ?? ''),
      scene: occurrence.sceneId === undefined ? undefined : titled(scene?.title ?? ''),
      items: [{ occurrence, index }],
    });
  });

  return result;
}

export function FindPanel({
  manuscriptId,
  outline,
  focusSignal,
  beforeSearch,
  onGo,
  onClose,
}: {
  readonly manuscriptId: string;
  readonly outline: readonly Outline[];
  /** Change à chaque demande d'ouverture (Ctrl+Maj+F) : le champ prend le focus. */
  readonly focusSignal: number;
  /** Enregistre le texte en cours ; renvoie le message d'échec éventuel. */
  readonly beforeSearch: () => Promise<string | undefined>;
  readonly onGo: (occurrence: Occurrence, query: string, matchCase: boolean) => void;
  readonly onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<{ result: Found; query: string; matchCase: boolean }>();
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    field.current?.querySelector('input')?.focus();
  }, [focusSignal]);

  const search = async () => {
    if (query.trim() === '') {
      return;
    }

    setBusy(true);
    setSaveError(undefined);
    // Le texte en cours de frappe est d'abord enregistré : on cherche dans la dernière version.
    const failed = await beforeSearch();

    if (failed !== undefined) {
      setBusy(false);
      setFound(undefined);
      setSaveError(`Recherche impossible : le texte de la scène n’est pas enregistré. ${failed}`);
      return;
    }

    const response = findSchema.parse(
      await window.romanStudio.invoke(
        'manuscripts:find',
        request({ manuscriptId, query: query.trim(), matchCase }),
      ),
    );
    setBusy(false);
    setFound({ result: response, query: query.trim(), matchCase });
  };

  const result = found?.result;

  return (
    <section className="find" aria-label="Rechercher dans le roman" data-testid="find-panel">
      <form
        className="find__form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void search();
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
      </form>

      <p className="find__summary" aria-live="polite" data-testid="find-summary">
        {busy
          ? 'Recherche…'
          : result === undefined
            ? ''
            : result.ok
              ? `${summary(result.data.total, result.data.scenes)}${
                  result.data.truncated
                    ? ` Les ${result.data.occurrences.length.toLocaleString('fr-FR')} premières sont affichées : précisez la recherche.`
                    : ''
                }`
              : ''}
      </p>
      {saveError === undefined ? null : (
        <StatusMessage status={{ state: 'error', message: saveError }} />
      )}
      {result !== undefined && !result.ok ? (
        <StatusMessage status={{ state: 'error', message: result.error.message }} />
      ) : null}

      {result?.ok === true && result.data.occurrences.length > 0 && found !== undefined ? (
        <ol className="find__groups" aria-label="Résultats">
          {groups(result.data.occurrences, outline).map((group) => (
            <li key={group.key} className="find__group">
              <h3 className="find__place">
                {group.chapter}
                {group.scene === undefined ? null : <> — {group.scene}</>}
              </h3>
              <ol className="find__results">
                {group.items.map(({ occurrence, index }) => (
                  <li key={index}>
                    <button
                      type="button"
                      className="find__result"
                      data-testid="find-result"
                      onClick={() => onGo(occurrence, found.query, found.matchCase)}
                    >
                      {KIND_LABELS[occurrence.kind] === undefined ? null : (
                        <span className="find__kind">{KIND_LABELS[occurrence.kind]} : </span>
                      )}
                      {occurrence.before}
                      <mark>{occurrence.match}</mark>
                      {occurrence.after}
                    </button>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
