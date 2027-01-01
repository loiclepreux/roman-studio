import { useEffect, useRef, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, TextArea } from '@roman-studio/ui';
import { z } from 'zod';

/**
 * Panneau « Annotations » (L12.05 ; REQ-FUN-032.01 à 032.04 ; description
 * docs/project/l12-spec.md, § 6) : notes privées de la scène, commentaires
 * de la scène, et « À traiter dans le roman ». Affichage seulement : les
 * commandes sont passées par l'atelier Écriture, qui enregistre d'abord le
 * texte.
 */

const anchorSchema = z
  .object({
    blockId: z.string(),
    from: z.number(),
    to: z.number(),
    quote: z.string(),
    state: z.enum(['attached', 'stale', 'ambiguous', 'orphaned']),
  })
  .loose();

const baseSchema = {
  id: z.string(),
  body: z.string(),
  author: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
};

export const annotationSchema = z.discriminatedUnion('kind', [
  z.object({ ...baseSchema, kind: z.literal('note'), sceneId: z.string() }).loose(),
  z
    .object({
      ...baseSchema,
      kind: z.literal('comment'),
      status: z.enum(['open', 'resolved']),
      anchor: anchorSchema,
    })
    .loose(),
]);

export const annotationsSchema = responseSchema(
  z.object({ annotations: z.array(annotationSchema) }).loose(),
);

const eventSchema = z
  .object({
    action: z.string(),
    detail: z.record(z.string(), z.unknown()),
    at: z.string(),
    author: z.string(),
  })
  .loose();

export const eventsSchema = responseSchema(z.object({ events: z.array(eventSchema) }).loose());

export type Annotation = z.infer<typeof annotationSchema>;
export type Note = Extract<Annotation, { kind: 'note' }>;
export type Comment = Extract<Annotation, { kind: 'comment' }>;
export type AnnotationEvent = z.infer<typeof eventSchema>;

export const STATE_LABELS: Record<Comment['anchor']['state'], string> = {
  attached: 'Attaché',
  stale: 'Texte modifié',
  ambiguous: 'À résoudre',
  orphaned: 'Orphelin',
};

const STATUS_LABELS: Record<Comment['status'], string> = { open: 'Ouvert', resolved: 'Résolu' };

const ACTION_LABELS: Record<string, string> = {
  created: 'Créé',
  edited: 'Texte de l’annotation modifié',
  resolved: 'Résolu',
  reopened: 'Rouvert',
  reattached: 'Rattaché à un autre passage',
  quote_accepted: 'Nouveau texte du passage gardé',
  moved: 'Rattachée à une autre scène',
};

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Début de la citation, pour les libellés et la liste. */
export function quoteLabel(quote: string): string {
  const flat = quote.replace(/\s+/gu, ' ').trim();
  return flat.length > 60 ? `${flat.slice(0, 59)}…` : flat;
}

function actionLabel(event: AnnotationEvent): string {
  if (event.action === 'anchor') {
    const state = event.detail['state'];
    const label =
      typeof state === 'string' && state in STATE_LABELS
        ? STATE_LABELS[state as Comment['anchor']['state']]
        : 'changé';
    return `Passage : ${label}`;
  }

  return ACTION_LABELS[event.action] ?? event.action;
}

export interface AnnotationsActions {
  readonly onAddNote: () => void;
  readonly onComment: () => void;
  readonly onSaveBody: (id: string, body: string) => Promise<string | undefined>;
  readonly onStatus: (id: string, status: Comment['status']) => void;
  readonly onGo: (comment: Comment) => void;
  readonly onReattach: (comment: Comment) => void;
  readonly onKeepText: (comment: Comment) => void;
  readonly onMoveNote: (note: Note) => void;
  readonly onDelete: (id: string) => Promise<string | undefined>;
  readonly loadEvents: (id: string) => Promise<readonly AnnotationEvent[] | string>;
  /** Texte actuel d'un passage modifié (dernier texte enregistré). */
  readonly currentText: (comment: Comment) => string | undefined;
}

export interface AnnotationsPanelProps extends AnnotationsActions {
  /** Scène ouverte ; null si aucune. */
  readonly scene: { readonly id: string; readonly title: string } | null;
  /** Identifiants des blocs de la scène ouverte. */
  readonly sceneBlocks: ReadonlySet<string>;
  /** Scènes existantes, par identifiant (titre). */
  readonly scenes: ReadonlyMap<string, string>;
  /** Scène de chaque bloc du roman. */
  readonly blockScenes: ReadonlyMap<string, string>;
  readonly annotations: readonly Annotation[];
  /** Annotation dont le texte est en cours de saisie (juste créée). */
  readonly editing: string | null;
  readonly onEditing: (id: string | null) => void;
  readonly error?: string | undefined;
  readonly busy: boolean;
  readonly onClose: () => void;
}

function BodyEditor({
  annotation,
  label,
  onSave,
  onDone,
}: {
  readonly annotation: Annotation;
  readonly label: string;
  readonly onSave: (id: string, body: string) => Promise<string | undefined>;
  readonly onDone: () => void;
}) {
  const [body, setBody] = useState(annotation.body);
  const [error, setError] = useState<string | undefined>(undefined);
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    field.current?.querySelector('textarea')?.focus();
  }, []);

  return (
    <div className="annotations__editor" ref={field}>
      <TextArea
        label={label}
        value={body}
        maxLength={10_000}
        rows={3}
        {...(error === undefined ? {} : { error })}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onDone();
          }
        }}
      />
      <div className="annotations__actions">
        <Button
          onClick={() => {
            void onSave(annotation.id, body).then((failed) => {
              if (failed === undefined) {
                onDone();
              } else {
                setError(failed);
              }
            });
          }}
        >
          Enregistrer
        </Button>
        <Button variant="quiet" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </div>
  );
}

function DeleteButton({
  what,
  onDelete,
}: {
  readonly what: string;
  readonly onDelete: () => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
      }}
      title={`Supprimer ${what} ?`}
      description="Suppression définitive, avec son historique. Le texte du roman n’est pas touché."
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" className="writing__small" aria-label={`Supprimer ${what}`}>
          Supprimer
        </Button>
      }
    >
      {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
      <Button
        onClick={() => {
          void onDelete().then((failed) => {
            if (failed === undefined) {
              setOpen(false);
            } else {
              setError(failed);
            }
          });
        }}
      >
        Supprimer
      </Button>
    </Dialog>
  );
}

function History({
  id,
  loadEvents,
}: {
  readonly id: string;
  readonly loadEvents: AnnotationsActions['loadEvents'];
}) {
  const [events, setEvents] = useState<readonly AnnotationEvent[] | string | null>(null);

  return (
    <details
      className="annotations__history"
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) {
          void loadEvents(id).then(setEvents);
        }
      }}
    >
      <summary>Historique</summary>
      {events === null ? null : typeof events === 'string' ? (
        <StatusMessage status={{ state: 'error', message: events }} />
      ) : (
        <ol className="annotations__events" data-testid="annotation-events">
          {events.map((event, index) => (
            <li key={`${event.at}-${String(index)}`}>
              {dateLabel(event.at)} — {actionLabel(event)}
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}

function NoteItem({
  note,
  props,
  orphan,
}: {
  readonly note: Note;
  readonly props: AnnotationsPanelProps;
  readonly orphan: boolean;
}) {
  const what = `la note « ${quoteLabel(note.body) || 'vide'} »`;

  return (
    <li className="annotations__item" data-testid="note">
      {props.editing === note.id ? (
        <BodyEditor
          annotation={note}
          label="Texte de la note"
          onSave={props.onSaveBody}
          onDone={() => props.onEditing(null)}
        />
      ) : (
        <>
          <p className="annotations__body">{note.body === '' ? <em>Note vide</em> : note.body}</p>
          <p className="annotations__meta">
            {orphan ? 'Scène supprimée · ' : ''}Créée le {dateLabel(note.createdAt)}
          </p>
          <div className="annotations__actions">
            {orphan ? (
              <Button
                variant="quiet"
                className="writing__small"
                disabled={props.scene === null || props.busy}
                onClick={() => props.onMoveNote(note)}
              >
                Rattacher à la scène ouverte
              </Button>
            ) : null}
            <Button
              variant="quiet"
              className="writing__small"
              aria-label={`Modifier ${what}`}
              onClick={() => props.onEditing(note.id)}
            >
              Modifier
            </Button>
            <DeleteButton what={what} onDelete={() => props.onDelete(note.id)} />
            <History id={note.id} loadEvents={props.loadEvents} />
          </div>
        </>
      )}
    </li>
  );
}

/** Ce que « Garder le nouveau texte » gardera : visible avant de cliquer. */
function CurrentText({ text }: { readonly text: string | undefined }) {
  return text === undefined || text.trim() === '' ? null : (
    <p className="annotations__meta" data-testid="current-text">
      Texte actuel : « {quoteLabel(text)} »
    </p>
  );
}

function CommentItem({
  comment,
  props,
  where,
}: {
  readonly comment: Comment;
  readonly props: AnnotationsPanelProps;
  /** Scène du passage, quand il n'est pas dans la scène ouverte. */
  readonly where?: string | undefined;
}) {
  const quote = quoteLabel(comment.anchor.quote);
  const what = `le commentaire « ${quote} »`;
  const { state } = comment.anchor;

  return (
    <li
      className={`annotations__item annotations__item--${comment.status}`}
      data-testid="comment"
      data-state={state}
      data-status={comment.status}
    >
      <p className="annotations__meta">
        <span className="annotations__badge">{STATUS_LABELS[comment.status]}</span>
        {' · '}
        <span
          className={`annotations__state annotations__state--${state}`}
          data-testid="anchor-state"
        >
          {STATE_LABELS[state]}
        </span>
        {where === undefined ? null : <> · {where}</>}
      </p>
      <p className="annotations__quote">« {quote} »</p>
      {state === 'stale' ? <CurrentText text={props.currentText(comment)} /> : null}
      {props.editing === comment.id ? (
        <BodyEditor
          annotation={comment}
          label="Texte du commentaire"
          onSave={props.onSaveBody}
          onDone={() => props.onEditing(null)}
        />
      ) : (
        <>
          <p className="annotations__body">
            {comment.body === '' ? <em>Commentaire vide</em> : comment.body}
          </p>
          <p className="annotations__meta">Créé le {dateLabel(comment.createdAt)}</p>
          <div className="annotations__actions">
            {state === 'attached' ? (
              <Button
                variant="quiet"
                className="writing__small"
                aria-label={`Aller au passage « ${quote} »`}
                onClick={() => props.onGo(comment)}
              >
                Aller au passage
              </Button>
            ) : null}
            {state === 'attached' ? null : (
              <Button
                variant="quiet"
                className="writing__small"
                aria-label={`Rattacher ${what} à la sélection`}
                disabled={props.scene === null || props.busy}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => props.onReattach(comment)}
              >
                Rattacher à la sélection
              </Button>
            )}
            {state === 'stale' ? (
              <Button
                variant="quiet"
                className="writing__small"
                aria-label={`Garder le nouveau texte pour ${what}`}
                disabled={props.busy}
                onClick={() => props.onKeepText(comment)}
              >
                Garder le nouveau texte
              </Button>
            ) : null}
            <Button
              variant="quiet"
              className="writing__small"
              aria-label={`${comment.status === 'open' ? 'Résoudre' : 'Rouvrir'} ${what}`}
              disabled={props.busy}
              onClick={() =>
                props.onStatus(comment.id, comment.status === 'open' ? 'resolved' : 'open')
              }
            >
              {comment.status === 'open' ? 'Résoudre' : 'Rouvrir'}
            </Button>
            <Button
              variant="quiet"
              className="writing__small"
              aria-label={`Modifier ${what}`}
              onClick={() => props.onEditing(comment.id)}
            >
              Modifier
            </Button>
            <DeleteButton what={what} onDelete={() => props.onDelete(comment.id)} />
            <History id={comment.id} loadEvents={props.loadEvents} />
          </div>
        </>
      )}
    </li>
  );
}

export function AnnotationsPanel(props: AnnotationsPanelProps) {
  const { scene, annotations, sceneBlocks, scenes, blockScenes } = props;
  const notes = annotations.filter(
    (annotation): annotation is Note =>
      annotation.kind === 'note' && annotation.sceneId === scene?.id,
  );
  const comments = annotations.filter(
    (annotation): annotation is Comment =>
      annotation.kind === 'comment' && sceneBlocks.has(annotation.anchor.blockId),
  );
  const open = comments.filter((comment) => comment.status === 'open');
  const resolved = comments.filter((comment) => comment.status === 'resolved');
  const elsewhere = annotations.filter(
    (annotation) =>
      (annotation.kind === 'note' && !scenes.has(annotation.sceneId)) ||
      (annotation.kind === 'comment' &&
        annotation.anchor.state !== 'attached' &&
        !sceneBlocks.has(annotation.anchor.blockId)),
  );

  return (
    <aside className="annotations" aria-label="Annotations" data-testid="annotations-panel">
      <div className="history__bar">
        <h2 className="history__title">Annotations</h2>
        <Button variant="quiet" onClick={props.onClose}>
          Fermer
        </Button>
      </div>
      {props.error === undefined ? null : (
        <StatusMessage status={{ state: 'error', message: props.error }} />
      )}
      {scene === null ? (
        <p className="writing__empty">Ouvrez une scène pour l’annoter.</p>
      ) : (
        <>
          <p className="annotations__scene">
            Scène : <strong>{scene.title}</strong>
          </p>
          <div className="annotations__actions">
            <Button variant="secondary" disabled={props.busy} onClick={props.onAddNote}>
              + Note privée
            </Button>
            <Button
              variant="secondary"
              disabled={props.busy}
              aria-keyshortcuts="Control+Shift+M"
              title="Commenter la sélection (Ctrl + Maj + M)"
              onMouseDown={(event) => event.preventDefault()}
              onClick={props.onComment}
            >
              + Commenter la sélection
            </Button>
          </div>
          <p className="annotations__rule">
            Les annotations ne font pas partie du texte : elles ne sont jamais exportées.
          </p>

          <h3 className="history__heading">Notes privées ({String(notes.length)})</h3>
          {notes.length === 0 ? (
            <p className="annotations__none">Aucune note pour cette scène.</p>
          ) : (
            <ul className="annotations__list" data-testid="notes">
              {notes.map((note) => (
                <NoteItem key={note.id} note={note} props={props} orphan={false} />
              ))}
            </ul>
          )}

          <h3 className="history__heading">Commentaires ({String(comments.length)})</h3>
          {open.length === 0 ? (
            <p className="annotations__none">Aucun commentaire ouvert dans cette scène.</p>
          ) : (
            <ul className="annotations__list" data-testid="comments">
              {open.map((comment) => (
                <CommentItem key={comment.id} comment={comment} props={props} />
              ))}
            </ul>
          )}
          {resolved.length === 0 ? null : (
            <details className="annotations__resolved">
              <summary>Résolus ({String(resolved.length)})</summary>
              <ul className="annotations__list" data-testid="resolved-comments">
                {resolved.map((comment) => (
                  <CommentItem key={comment.id} comment={comment} props={props} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <details className="annotations__elsewhere" data-testid="elsewhere">
        <summary>À traiter dans le roman ({String(elsewhere.length)})</summary>
        {elsewhere.length === 0 ? (
          <p className="annotations__none">Rien à traiter.</p>
        ) : (
          <ul className="annotations__list">
            {elsewhere.map((annotation) => {
              if (annotation.kind === 'note') {
                return <NoteItem key={annotation.id} note={annotation} props={props} orphan />;
              }

              const sceneId = blockScenes.get(annotation.anchor.blockId);
              const title = sceneId === undefined ? undefined : scenes.get(sceneId);
              return (
                <CommentItem
                  key={annotation.id}
                  comment={annotation}
                  props={props}
                  where={title === undefined ? 'Passage disparu' : `Scène « ${title} »`}
                />
              );
            })}
          </ul>
        )}
      </details>
    </aside>
  );
}
