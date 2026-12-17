import { useRef, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, ChoiceGroup, Dialog, StatusMessage, TextField } from '@roman-studio/ui';
import { z } from 'zod';

import { mutation, request, saves } from './api.ts';
import {
  excludedLine,
  inventoryLines,
  reportSchema,
  SEVERITY_LABELS,
  TRACKED_LABELS,
  trackedSummary,
  trackedTotal,
  type ImportReportView,
} from './importReport.ts';
import { formatDate } from './library.ts';

/**
 * Importation d'un document Word (L07.03 ; REQ-FUN-002.01, 031.01,
 * 031.02) : choix par la fenêtre du système, analyse isolée, rapport,
 * puis « Importer » ou « Annuler ». Rien n'est créé avant « Importer ».
 */

const chooseSchema = responseSchema(
  z.strictObject({ token: z.string(), name: z.string(), expiresInMs: z.number() }),
);
const prepareSchema = responseSchema(
  z.strictObject({
    importId: z.string(),
    name: z.string(),
    title: z.string(),
    report: reportSchema,
    expiresInMs: z.number(),
  }),
);
const confirmSchema = responseSchema(
  z.strictObject({ projectId: z.string(), manuscriptId: z.string(), title: z.string() }),
);
const storedReportSchema = responseSchema(
  z.strictObject({
    sourceName: z.string(),
    sourceSha256: z.string(),
    trackedChanges: z.enum(['none', 'accepted', 'rejected']),
    importedAt: z.string(),
    report: reportSchema,
  }),
);

type TrackedChoice = 'accept' | 'reject';

const TRACKED_CHOICES = [
  { value: 'accept' as const, label: 'Accepter les modifications' },
  { value: 'reject' as const, label: 'Garder le texte d’origine' },
];

function List({ items, empty }: { readonly items: readonly string[]; readonly empty: string }) {
  return items.length === 0 ? (
    <p>{empty}</p>
  ) : (
    <ul className="import-report__list">
      {items.map((item, index) => (
        <li key={`${String(index)}-${item}`}>{item}</li>
      ))}
    </ul>
  );
}

/** Rapport lisible : contenu trouvé, pertes, exclusions, anomalies. */
export function ImportReportDetails({ report }: { readonly report: ImportReportView }) {
  return (
    <div className="import-report" data-testid="import-report">
      <h3>Contenu trouvé</h3>
      <List items={inventoryLines(report)} empty="Aucun contenu." />
      {report.noChapter ? (
        <p>
          Aucun titre de chapitre (style « Titre 1 ») : le texte est placé dans un seul chapitre.
        </p>
      ) : null}

      <h3>Pertes et changements</h3>
      <List
        items={report.losses.map((loss) => `${loss.label} — ${loss.count.toLocaleString('fr-FR')}`)}
        empty="Aucune perte."
      />

      <h3>Éléments exclus, jamais exécutés</h3>
      <List items={report.excluded.map(excludedLine)} empty="Aucun élément exclu." />

      <h3>Anomalies</h3>
      {report.anomalies.length === 0 ? (
        <p>Aucune anomalie.</p>
      ) : (
        <ul className="import-report__list" data-testid="import-anomalies">
          {report.anomalies.map((anomaly) => (
            <li key={anomaly.code} data-severity={anomaly.severity}>
              <strong>{SEVERITY_LABELS[anomaly.severity]}</strong> : {anomaly.message}
              {anomaly.count > 1 ? ` (${anomaly.count.toLocaleString('fr-FR')} fois)` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Prepared {
  readonly importId: string;
  readonly name: string;
  readonly report: ImportReportView;
}

type Phase = 'choosing' | 'analyzing' | 'ready' | 'importing' | 'failed';

export function ImportDialog({ onImported }: { readonly onImported: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('choosing');
  const [prepared, setPrepared] = useState<Prepared | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [choice, setChoice] = useState<TrackedChoice | ''>('');
  const [error, setError] = useState<string | undefined>(undefined);
  // Chaque ouverture est une séance ; une réponse d'une séance fermée est abandonnée.
  const session = useRef(0);
  const pending = useRef<string | undefined>(undefined);
  // Pendant « Importer », la fenêtre ne se ferme pas : l'annulation croiserait la confirmation.
  const importing = useRef(false);

  /** Annule l'attente en cours, s'il y en a une : sa copie est effacée. */
  const release = () => {
    const importId = pending.current;
    pending.current = undefined;

    if (importId !== undefined) {
      void window.romanStudio.invoke('imports:cancel', request({ importId }));
    }
  };

  const reset = () => {
    setPhase('choosing');
    setPrepared(undefined);
    setTitle('');
    setChoice('');
    setError(undefined);
  };

  const fail = (message: string) => {
    setError(message);
    setPhase('failed');
  };

  const start = async () => {
    const current = session.current;
    const chosen = chooseSchema.parse(
      await window.romanStudio.invoke('imports:choose', request({})),
    );

    if (current !== session.current) {
      return;
    }

    if (!chosen.ok) {
      if (chosen.error.code === 'CANCELLED') {
        // Choix annulé dans la fenêtre du système : rien à montrer.
        session.current += 1;
        setOpen(false);
        reset();
      } else {
        fail(chosen.error.message);
      }
      return;
    }

    setPhase('analyzing');
    const response = prepareSchema.parse(
      await window.romanStudio.invoke('imports:prepare', request({ token: chosen.data.token })),
    );

    if (!response.ok) {
      if (current === session.current) {
        fail(response.error.message);
      }
      return;
    }

    pending.current = response.data.importId;

    if (current !== session.current) {
      // Fenêtre fermée pendant l'analyse : l'attente est aussitôt annulée.
      release();
      return;
    }

    setPrepared(response.data);
    setTitle(response.data.title);
    setPhase('ready');
  };

  const change = (next: boolean) => {
    if (!next && importing.current) {
      return;
    }

    session.current += 1;
    setOpen(next);
    reset();

    if (next) {
      void start();
    } else {
      release();
    }
  };

  const tracked = prepared !== undefined && trackedTotal(prepared.report) > 0;
  const blocked = prepared !== undefined && !prepared.report.activationAllowed;
  const ready =
    phase === 'ready' &&
    prepared !== undefined &&
    !blocked &&
    title.trim() !== '' &&
    (!tracked || choice !== '');

  const submit = async () => {
    if (!ready || prepared === undefined) {
      return;
    }

    importing.current = true;
    setPhase('importing');
    setError(undefined);
    const response = await saves.track(async () =>
      confirmSchema.parse(
        await window.romanStudio.invoke(
          'imports:confirm',
          mutation({
            importId: prepared.importId,
            title: title.trim(),
            ...(tracked && choice !== '' ? { trackedChanges: choice } : {}),
          }),
        ),
      ),
    );
    importing.current = false;

    if (!response.ok) {
      if (response.error.code === 'NOT_FOUND') {
        // Attente expirée : il n'y a plus rien à annuler.
        pending.current = undefined;
        fail(response.error.message);
      } else {
        setError(response.error.message);
        setPhase('ready');
      }
      return;
    }

    pending.current = undefined;
    session.current += 1;
    setOpen(false);
    reset();
    onImported(response.data.title);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title="Importer un document Word"
      description="Le document d’origine n’est jamais modifié. Rien n’est créé avant « Importer »."
      closeLabel="Annuler"
      trigger={<Button variant="secondary">Importer un document Word</Button>}
    >
      {phase === 'choosing' ? (
        <StatusMessage
          status={{
            state: 'loading',
            message: 'Choisissez un document dans la fenêtre de Windows…',
          }}
        />
      ) : null}
      {phase === 'analyzing' ? (
        <StatusMessage status={{ state: 'loading', message: 'Analyse du document…' }} />
      ) : null}
      {phase === 'failed' && error !== undefined ? (
        <StatusMessage status={{ state: 'error', message: error }} />
      ) : null}
      {prepared !== undefined && (phase === 'ready' || phase === 'importing') ? (
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <p data-testid="import-source">
            Document : <strong>{prepared.name}</strong>
          </p>
          <TextField
            label="Titre du roman"
            value={title}
            maxLength={200}
            autoComplete="off"
            onChange={(event) => setTitle(event.target.value)}
            {...(title.trim() === '' ? { error: 'Le titre est obligatoire.' } : {})}
          />
          <ImportReportDetails report={prepared.report} />
          {tracked ? (
            <>
              <p>{trackedSummary(prepared.report)}</p>
              <ChoiceGroup<TrackedChoice | ''>
                legend="Modifications suivies"
                choices={TRACKED_CHOICES}
                value={choice}
                onChange={setChoice}
              />
            </>
          ) : null}
          {blocked ? (
            <StatusMessage
              status={{
                state: 'error',
                message:
                  'Importation impossible : une anomalie bloquante a été trouvée. Le document n’est pas modifié ; corrigez-le dans Word, puis relancez l’importation.',
              }}
            />
          ) : null}
          {error === undefined ? null : (
            <StatusMessage status={{ state: 'error', message: error }} />
          )}
          {phase === 'importing' ? (
            <StatusMessage status={{ state: 'loading', message: 'Importation…' }} />
          ) : null}
          <Button type="submit" disabled={!ready}>
            Importer
          </Button>
        </form>
      ) : null}
    </Dialog>
  );
}

/** Rapport d'un roman déjà importé, en lecture seule (fiche de la Bibliothèque). */
export function StoredReportDialog({
  manuscriptId,
  title,
}: {
  readonly manuscriptId: string;
  readonly title: string;
}) {
  const [open, setOpen] = useState(false);
  const [stored, setStored] = useState<z.infer<typeof storedReportSchema> | undefined>(undefined);

  const change = (next: boolean) => {
    setOpen(next);
    setStored(undefined);

    if (next) {
      void window.romanStudio
        .invoke('imports:report', request({ manuscriptId }))
        .then((response) => setStored(storedReportSchema.parse(response)));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title={`Rapport d’importation de « ${title} »`}
      trigger={
        <Button variant="quiet" aria-label={`Rapport d’importation de ${title}`}>
          Rapport d’importation
        </Button>
      }
    >
      {stored === undefined ? (
        <StatusMessage status={{ state: 'loading', message: 'Chargement du rapport…' }} />
      ) : !stored.ok ? (
        <StatusMessage status={{ state: 'error', message: stored.error.message }} />
      ) : (
        <>
          <p data-testid="import-source">
            Importé le {formatDate(stored.data.importedAt)} depuis{' '}
            <strong>{stored.data.sourceName}</strong> ({TRACKED_LABELS[stored.data.trackedChanges]}
            ).
          </p>
          <ImportReportDetails report={stored.data.report} />
        </>
      )}
    </Dialog>
  );
}
