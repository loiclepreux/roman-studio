import { useRef, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, ChoiceGroup, Dialog, StatusMessage } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

/**
 * Exporter le roman (L09.03 ; REQ-FUN-064.01, 064.03, 064.04) : format,
 * rapport, fichier, puis « Exporter ». Le texte en cours est enregistré
 * d'abord : on exporte la dernière version enregistrée.
 *
 * La fenêtre ne reçoit jamais le chemin du fichier (D46) : seulement son
 * nom et le fait qu'il existe déjà. Un fichier existant n'est remplacé
 * qu'avec la case « Remplacer le fichier existant » cochée.
 */

const count = z.number().int().nonnegative();
const entry = z.object({ code: z.string(), label: z.string(), count });

const reportSchema = z.object({
  format: z.enum(['docx', 'pdf']),
  counts: z.object({
    chapters: count,
    scenes: count,
    paragraphs: count,
    tables: count,
    images: count,
    footnotes: count,
    endnotes: count,
    words: count,
  }),
  adapted: z.array(entry),
  notExported: z.array(entry),
  blocking: z.array(entry.extend({ chapters: z.array(z.number().int()) })),
  exportable: z.boolean(),
});

type ExportReportView = z.infer<typeof reportSchema>;

const prepareSchema = responseSchema(
  z.object({ exportId: z.string(), title: z.string(), report: reportSchema }),
);
const destinationSchema = responseSchema(z.object({ name: z.string(), exists: z.boolean() }));
const confirmSchema = responseSchema(
  z.object({ name: z.string(), bytes: count, replaced: z.boolean() }),
);

export type ExportFormat = 'docx' | 'pdf';

const FORMATS: readonly { value: ExportFormat; label: string }[] = [
  { value: 'docx', label: 'Word (.docx)' },
  { value: 'pdf', label: 'PDF' },
];

const number = new Intl.NumberFormat('fr-FR');

/** Taille lisible : « 48 Ko », « 2,4 Mo ». */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${number.format(Math.max(1, Math.round(bytes / 1024)))} Ko`;
  }

  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} Mo`;
}

const plural = (value: number, one: string, many: string) =>
  `${number.format(value)} ${value > 1 ? many : one}`;

/** Lignes « exporté » du rapport. */
export function exportedLines(report: ExportReportView): string[] {
  const { counts } = report;
  const lines = [
    plural(counts.chapters, 'chapitre', 'chapitres'),
    plural(counts.scenes, 'scène', 'scènes'),
    plural(counts.words, 'mot', 'mots'),
  ];

  if (counts.images > 0) lines.push(plural(counts.images, 'image', 'images'));
  if (counts.tables > 0) lines.push(plural(counts.tables, 'tableau', 'tableaux'));
  if (counts.footnotes + counts.endnotes > 0) {
    lines.push(plural(counts.footnotes + counts.endnotes, 'note', 'notes'));
  }

  return lines;
}

const chapterList = (chapters: readonly number[]) =>
  chapters.length === 1
    ? `chapitre ${String(chapters[0])}`
    : `chapitres ${chapters.map(String).join(', ')}`;

function ExportReportDetails({ report }: { readonly report: ExportReportView }) {
  return (
    <div className="export__report" data-testid="export-report">
      <h3>Exporté</h3>
      <p>{exportedLines(report).join(' · ')}</p>
      {report.adapted.length > 0 ? (
        <>
          <h3>Adapté</h3>
          <ul>
            {report.adapted.map((item) => (
              <li key={item.code}>
                {item.label} ({number.format(item.count)})
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {report.notExported.length > 0 ? (
        <>
          <h3>Non exporté</h3>
          <ul>
            {report.notExported.map((item) => (
              <li key={item.code}>
                {item.label} ({number.format(item.count)})
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {report.blocking.length > 0 ? (
        <>
          <h3>À corriger avant d’exporter</h3>
          <ul data-testid="export-blocking">
            {report.blocking.map((item) => (
              <li key={item.code}>
                {item.label} : {chapterList(item.chapters)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

type Phase = 'preparing' | 'ready' | 'exporting' | 'done' | 'failed';

interface Destination {
  readonly name: string;
  readonly exists: boolean;
}

export function ExportDialog({
  manuscriptId,
  beforeExport,
}: {
  readonly manuscriptId: string;
  /** Enregistre le texte en cours ; renvoie le message d'échec éventuel. */
  readonly beforeExport: () => Promise<string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('docx');
  const [phase, setPhase] = useState<Phase>('preparing');
  const [report, setReport] = useState<ExportReportView | undefined>(undefined);
  const [destination, setDestination] = useState<Destination | undefined>(undefined);
  const [replace, setReplace] = useState(false);
  const [message, setMessage] = useState<string | undefined>(undefined);
  const [done, setDone] = useState<string | undefined>(undefined);
  // Chaque préparation est une séance ; une réponse d'une séance passée est abandonnée.
  const session = useRef(0);
  const exportId = useRef<string | undefined>(undefined);

  /** Abandonne l'exportation en attente (ou en cours) : rien n'est publié. */
  const release = () => {
    const current = exportId.current;
    exportId.current = undefined;

    if (current !== undefined) {
      void window.romanStudio.invoke('exports:cancel', request({ exportId: current }));
    }
  };

  const prepare = async (chosen: ExportFormat) => {
    release();
    session.current += 1;
    const current = session.current;
    setPhase('preparing');
    setReport(undefined);
    setDestination(undefined);
    setReplace(false);
    setMessage(undefined);
    setDone(undefined);

    const failed = await beforeExport();

    if (current !== session.current) return;

    if (failed !== undefined) {
      setMessage(failed);
      setPhase('failed');
      return;
    }

    const response = prepareSchema.parse(
      await window.romanStudio.invoke('exports:prepare', request({ manuscriptId, format: chosen })),
    );

    if (current !== session.current) {
      if (response.ok) {
        void window.romanStudio.invoke(
          'exports:cancel',
          request({ exportId: response.data.exportId }),
        );
      }
      return;
    }

    if (!response.ok) {
      setMessage(response.error.message);
      setPhase('failed');
      return;
    }

    exportId.current = response.data.exportId;
    setReport(response.data.report);
    setPhase('ready');
  };

  const change = (next: boolean) => {
    if (!next) {
      // Échap ou « Fermer » : l'exportation en attente ou en cours est abandonnée.
      session.current += 1;
      release();
    }

    setOpen(next);

    if (next) {
      setFormat('docx');
      void prepare('docx');
    }
  };

  const choose = async () => {
    const current = exportId.current;
    if (current === undefined) return;

    setMessage(undefined);
    const response = destinationSchema.parse(
      await window.romanStudio.invoke('exports:chooseDestination', request({ exportId: current })),
    );

    if (current !== exportId.current) return;

    if (!response.ok) {
      // Choix annulé dans la fenêtre de Windows : rien à signaler.
      if (response.error.code !== 'CANCELLED') setMessage(response.error.message);
      return;
    }

    setDestination(response.data);
    setReplace(false);
  };

  const submit = async () => {
    const current = exportId.current;
    if (current === undefined || destination === undefined) return;

    setPhase('exporting');
    setMessage(undefined);
    const response = confirmSchema.parse(
      await window.romanStudio.invoke(
        'exports:confirm',
        request({ exportId: current, replace: destination.exists && replace }),
      ),
    );

    if (current !== exportId.current) {
      // Annulée ou fenêtre fermée pendant l'export : rien n'est affiché.
      return;
    }

    if (!response.ok) {
      if (response.error.code === 'NOT_FOUND') {
        // Attente expirée : il faut tout reprendre.
        exportId.current = undefined;
        setMessage(response.error.message);
        setPhase('failed');
      } else {
        setMessage(response.error.message);
        setPhase('ready');
      }
      return;
    }

    exportId.current = undefined;
    setDone(`Exporté : ${response.data.name} (${formatSize(response.data.bytes)})`);
    setPhase('done');
  };

  const cancel = () => {
    session.current += 1;
    release();
    setMessage('Exportation annulée : aucun fichier n’a été écrit ni remplacé.');
    setPhase('failed');
  };

  const blocked = report !== undefined && !report.exportable;
  const needsConsent = destination?.exists === true && !replace;
  const ready = phase === 'ready' && !blocked && destination !== undefined && !needsConsent;
  const busy = phase === 'exporting';

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title="Exporter le roman"
      description="La dernière version enregistrée est exportée. Le roman n’est jamais modifié."
      closeLabel="Fermer"
      trigger={<Button variant="quiet">Exporter…</Button>}
    >
      <form
        className="form export"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <ChoiceGroup<ExportFormat>
          legend="Format"
          choices={FORMATS}
          value={format}
          onChange={(next) => {
            if (busy) return;
            setFormat(next);
            void prepare(next);
          }}
        />
        {phase === 'preparing' ? (
          <StatusMessage status={{ state: 'loading', message: 'Préparation du rapport…' }} />
        ) : null}
        {report !== undefined ? <ExportReportDetails report={report} /> : null}
        {blocked ? (
          <StatusMessage
            status={{
              state: 'error',
              message:
                'Exportation impossible dans ce format : corrigez d’abord les points indiqués dans le roman.',
            }}
          />
        ) : null}
        {report !== undefined && !blocked && phase !== 'done' ? (
          <div className="export__destination">
            <Button variant="secondary" onClick={() => void choose()} disabled={busy}>
              Choisir le fichier…
            </Button>
            {destination === undefined ? (
              <p>Aucun fichier choisi.</p>
            ) : (
              <p data-testid="export-destination">
                Fichier : <strong>{destination.name}</strong>
                {destination.exists ? ' (existe déjà)' : ''}
              </p>
            )}
            {destination?.exists === true ? (
              <label className="export__option">
                <input
                  type="checkbox"
                  checked={replace}
                  disabled={busy}
                  onChange={(event) => setReplace(event.target.checked)}
                />
                Remplacer le fichier existant
              </label>
            ) : null}
          </div>
        ) : null}
        {busy ? (
          <StatusMessage
            status={{
              state: 'loading',
              message: 'Export en cours… (création, vérification, enregistrement)',
            }}
          />
        ) : null}
        {done === undefined ? null : <StatusMessage status={{ state: 'success', message: done }} />}
        {message === undefined ? null : <StatusMessage status={{ state: 'error', message }} />}
        <div className="export__actions">
          {busy ? (
            <Button variant="secondary" onClick={cancel}>
              Annuler
            </Button>
          ) : (
            <Button type="submit" disabled={!ready}>
              Exporter
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
