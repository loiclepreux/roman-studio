import { useCallback, useEffect, useState } from 'react';

import { blockPlainText, responseSchema, type BlockNode } from '@roman-studio/shared';
import { Button, Dialog, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { mutation, request } from './api.ts';

/**
 * Historique d'un roman et instantanés (L08.01 ; REQ-FUN-069.01, 069.02) :
 * versions de la plus récente à la plus ancienne, regroupées par jour ;
 * consulter (lecture seule), restaurer (nouvelle version, rien n'est
 * effacé), créer et renommer des instantanés.
 */

const revisionSchema = z
  .object({
    sequence: z.number().int(),
    kind: z.enum(['initial', 'edit', 'restore', 'import']),
    message: z.string(),
    createdAt: z.string(),
  })
  .loose();

const snapshotSchema = z
  .object({
    snapshotId: z.string(),
    sequence: z.number().int(),
    name: z.string(),
    origin: z.enum(['manual', 'auto']),
    createdAt: z.string(),
    renamedAt: z.string().optional(),
  })
  .loose();

const versionsSchema = responseSchema(
  z.strictObject({
    revisions: z.array(revisionSchema),
    more: z.boolean(),
    snapshots: z.array(snapshotSchema),
  }),
);

const readSchema = responseSchema(
  z
    .object({
      state: z.object({
        chapters: z.array(
          z
            .object({
              title: z.string(),
              scenes: z.array(
                z
                  .object({
                    title: z.string(),
                    blocks: z.array(z.object({ node: z.unknown() }).loose()),
                  })
                  .loose(),
              ),
            })
            .loose(),
        ),
      }),
    })
    .loose(),
);

const changedSchema = responseSchema(z.unknown());

export type Revision = z.infer<typeof revisionSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
type VersionText =
  z.infer<typeof readSchema> extends infer R
    ? R extends { ok: true; data: infer D }
      ? D
      : never
    : never;

/** Nature d'une version, telle que l'auteur la comprend. */
export function kindLabel(revision: Pick<Revision, 'kind' | 'message'>): string {
  switch (revision.kind) {
    case 'initial':
      return 'Création';
    case 'import':
      return 'Importation';
    case 'restore':
      return 'Restauration';
    case 'edit':
      return revision.message.startsWith('Remplacement de ') ? 'Remplacement' : 'Enregistrement';
  }
}

/** « jeudi 17 décembre 2026 » : en-tête d'un jour. */
export function dayLabel(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
}

/** « 14:05 ». */
export function timeLabel(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** Regroupe les versions par jour, dans l'ordre reçu (plus récentes d'abord). */
export function byDay(revisions: readonly Revision[]): { day: string; items: Revision[] }[] {
  const groups: { day: string; items: Revision[] }[] = [];

  for (const revision of revisions) {
    const day = dayLabel(revision.createdAt);
    const last = groups.at(-1);

    if (last?.day === day) {
      last.items.push(revision);
    } else {
      groups.push({ day, items: [revision] });
    }
  }

  return groups;
}

/** Texte d'une version, en lecture seule. */
function VersionView({ text }: { readonly text: VersionText }) {
  return (
    <div className="history__text" data-testid="version-text">
      {text.state.chapters.map((chapter, chapterIndex) => (
        <section key={chapterIndex}>
          <h3>{chapter.title.trim() === '' ? 'Sans titre' : chapter.title}</h3>
          {chapter.scenes.map((scene, sceneIndex) => (
            <div key={sceneIndex}>
              <h4>{scene.title.trim() === '' ? 'Scène sans titre' : scene.title}</h4>
              {scene.blocks.map((block, blockIndex) => {
                const plain = blockPlainText(block.node as BlockNode);
                return plain.trim() === '' ? null : <p key={blockIndex}>{plain}</p>;
              })}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function ViewDialog({
  manuscriptId,
  revision,
}: {
  readonly manuscriptId: string;
  readonly revision: Revision;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<z.infer<typeof readSchema>>();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setText(undefined);

        if (next) {
          void window.romanStudio
            .invoke('manuscripts:read', request({ manuscriptId, sequence: revision.sequence }))
            .then((response) => setText(readSchema.parse(response)));
        }
      }}
      title={`Version ${String(revision.sequence)} — ${dayLabel(revision.createdAt)}, ${timeLabel(revision.createdAt)}`}
      description="Lecture seule : rien n’est modifié."
      closeLabel="Fermer"
      trigger={
        <Button variant="quiet" aria-label={`Consulter la version ${String(revision.sequence)}`}>
          Consulter
        </Button>
      }
    >
      {text === undefined ? (
        <StatusMessage status={{ state: 'loading', message: 'Chargement de la version…' }} />
      ) : text.ok ? (
        <VersionView text={text.data} />
      ) : (
        <StatusMessage status={{ state: 'error', message: text.error.message }} />
      )}
    </Dialog>
  );
}

function RestoreDialog({
  revision,
  onRestore,
}: {
  readonly revision: Revision;
  readonly onRestore: (sequence: number) => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const when = `${dayLabel(revision.createdAt)}, ${timeLabel(revision.createdAt)}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setOpen(next);
          setError(undefined);
        }
      }}
      title={`Restaurer la version ${String(revision.sequence)} ?`}
      description={`Le texte redevient celui du ${when}. Le texte actuel n’est pas perdu : il reste dans l’historique, avec un instantané automatique.`}
      closeLabel="Annuler"
      trigger={
        <Button variant="quiet" aria-label={`Restaurer la version ${String(revision.sequence)}`}>
          Restaurer
        </Button>
      }
    >
      {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
      <Button
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void onRestore(revision.sequence).then((failed) => {
            setBusy(false);

            if (failed === undefined) {
              setOpen(false);
            } else {
              setError(failed);
            }
          });
        }}
      >
        Restaurer
      </Button>
    </Dialog>
  );
}

function NameDialog({
  title,
  label,
  trigger,
  initial,
  onSave,
}: {
  readonly title: string;
  readonly label: string;
  readonly trigger: React.ReactElement;
  readonly initial: string;
  readonly onSave: (name: string) => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setOpen(next);
          setName(initial);
          setError(undefined);
        }
      }}
      title={title}
      closeLabel="Annuler"
      trigger={trigger}
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();

          if (name.trim() === '') {
            return;
          }

          setBusy(true);
          void onSave(name.trim()).then((failed) => {
            setBusy(false);

            if (failed === undefined) {
              setOpen(false);
            } else {
              setError(failed);
            }
          });
        }}
      >
        <TextField
          label={label}
          value={name}
          maxLength={200}
          autoComplete="off"
          onChange={(event) => setName(event.target.value.replace(/[\r\n\t]/gu, ' '))}
          {...(name.trim() === '' ? { error: 'Le nom est obligatoire.' } : {})}
        />
        {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
        <Button type="submit" disabled={busy || name.trim() === ''}>
          Enregistrer
        </Button>
      </form>
    </Dialog>
  );
}

export function HistoryPanel({
  manuscriptId,
  prepare,
  onRestore,
  onClose,
}: {
  readonly manuscriptId: string;
  /** Enregistre le texte en cours ; renvoie la version actuelle, ou le message d'échec. */
  readonly prepare: () => Promise<{ sequence: number } | { failed: string }>;
  readonly onRestore: (sequence: number) => Promise<string | undefined>;
  readonly onClose: () => void;
}) {
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | undefined>(undefined);

  const load = useCallback(
    async (before?: number) => {
      setLoading(true);
      const response = versionsSchema.parse(
        await window.romanStudio.invoke(
          'manuscripts:versions',
          request({ manuscriptId, ...(before === undefined ? {} : { before }) }),
        ),
      );
      setLoading(false);

      if (!response.ok) {
        setError(response.error.message);
        return;
      }

      setError(undefined);
      setRevisions((current) =>
        before === undefined ? response.data.revisions : [...current, ...response.data.revisions],
      );
      setSnapshots(response.data.snapshots);
      setMore(response.data.more);
    },
    [manuscriptId],
  );

  /** Enregistre le texte en cours, puis relit l'historique. */
  const refresh = useCallback(async () => {
    const prepared = await prepare();

    if ('failed' in prepared) {
      setError(prepared.failed);
      return;
    }

    await load();
  }, [load, prepare]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const snapshotsOf = (sequence: number) =>
    snapshots.filter((snapshot) => snapshot.sequence === sequence);
  const head = revisions[0]?.sequence;

  const createSnapshot = async (name: string): Promise<string | undefined> => {
    const prepared = await prepare();

    if ('failed' in prepared) {
      return prepared.failed;
    }

    const response = changedSchema.parse(
      await window.romanStudio.invoke(
        'manuscripts:createSnapshot',
        mutation({ manuscriptId, sequence: prepared.sequence, name }),
      ),
    );

    if (!response.ok) {
      return response.error.message;
    }

    setNotice(`Instantané « ${name} » créé.`);
    await load();
    return undefined;
  };

  const renameSnapshot = async (snapshot: Snapshot, name: string) => {
    const response = changedSchema.parse(
      await window.romanStudio.invoke(
        'manuscripts:renameSnapshot',
        mutation({ manuscriptId, snapshotId: snapshot.snapshotId, name }),
      ),
    );

    if (!response.ok) {
      return response.error.message;
    }

    setNotice(`Instantané renommé « ${name} ».`);
    await load();
    return undefined;
  };

  const restore = async (sequence: number) => {
    const failed = await onRestore(sequence);

    if (failed === undefined) {
      setNotice(`Version ${String(sequence)} restaurée, dans une nouvelle version.`);
      await load();
    }

    return failed;
  };

  return (
    <section className="history" aria-label="Historique du roman" data-testid="history-panel">
      <div className="history__bar">
        <h2 className="history__title">Historique</h2>
        <NameDialog
          title="Créer un instantané de la version actuelle"
          label="Nom de l’instantané"
          initial=""
          trigger={<Button variant="secondary">Créer un instantané</Button>}
          onSave={createSnapshot}
        />
        <Button variant="quiet" onClick={() => void refresh()}>
          Actualiser
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Fermer l’historique
        </Button>
      </div>

      {error === undefined ? null : <StatusMessage status={{ state: 'error', message: error }} />}
      {notice === undefined ? null : (
        <div aria-live="polite">
          <StatusMessage status={{ state: 'success', message: notice }} />
        </div>
      )}

      <h3 className="history__heading">Instantanés</h3>
      {snapshots.length === 0 ? (
        <p>Aucun instantané pour l’instant.</p>
      ) : (
        <ul className="history__snapshots" data-testid="snapshot-list">
          {snapshots.map((snapshot) => (
            <li key={snapshot.snapshotId} className="history__snapshot">
              <span>
                <strong>{snapshot.name}</strong> — version {snapshot.sequence},{' '}
                {snapshot.origin === 'auto' ? 'automatique' : 'par Vous'},{' '}
                {dayLabel(snapshot.createdAt)} à {timeLabel(snapshot.createdAt)}
              </span>
              <NameDialog
                title="Renommer l’instantané"
                label="Nouveau nom"
                initial={snapshot.name}
                trigger={
                  <Button variant="quiet" aria-label={`Renommer l’instantané ${snapshot.name}`}>
                    Renommer
                  </Button>
                }
                onSave={(name) => renameSnapshot(snapshot, name)}
              />
            </li>
          ))}
        </ul>
      )}

      <h3 className="history__heading">Versions</h3>
      <p className="history__rule">
        Au-delà de 90 jours, une version par jour est gardée ; les instantanés le sont toujours.
      </p>
      <div className="history__days" data-testid="version-list">
        {byDay(revisions).map((group) => (
          <section key={group.day} className="history__day">
            <h4 className="history__date">{group.day}</h4>
            <ol className="history__versions">
              {group.items.map((revision) => (
                <li key={revision.sequence} className="history__version" data-testid="version">
                  <div className="history__summary">
                    <span className="history__time">{timeLabel(revision.createdAt)}</span>{' '}
                    <strong>{kindLabel(revision)}</strong>
                    {revision.sequence === head ? ' (version actuelle)' : ''} — par Vous
                    {revision.message === '' ? null : (
                      <span className="history__message"> — {revision.message}</span>
                    )}
                    {snapshotsOf(revision.sequence).map((snapshot) => (
                      <span key={snapshot.snapshotId} className="history__badge">
                        {' '}
                        Instantané : {snapshot.name}
                      </span>
                    ))}
                  </div>
                  <div className="history__actions">
                    <ViewDialog manuscriptId={manuscriptId} revision={revision} />
                    {revision.sequence === head ? null : (
                      <RestoreDialog revision={revision} onRestore={restore} />
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      {loading ? (
        <StatusMessage status={{ state: 'loading', message: 'Chargement de l’historique…' }} />
      ) : null}
      {more && !loading ? (
        <Button variant="quiet" onClick={() => void load(revisions.at(-1)?.sequence)}>
          Plus ancien
        </Button>
      ) : null}
    </section>
  );
}
