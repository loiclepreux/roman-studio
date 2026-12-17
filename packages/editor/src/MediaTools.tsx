import { useId, useState } from 'react';

import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

import { Button, ChoiceGroup, Dialog, StatusMessage, TextArea, TextField } from '@roman-studio/ui';

import { noteText, type NoteKind } from './convert.ts';
import {
  canInsertNote,
  insertImage,
  insertNote,
  insertTable,
  isInTable,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  noteAttrs,
  selectedMedia,
  tableCommands,
  updateMedia,
  type ImageSource,
} from './media.ts';

/**
 * Insertion de tableaux, d'images et de notes (L06.05 ; REQ-FUN-029.02) :
 * barre « Insertion » et fenêtres de saisie. Tout est faisable au clavier.
 */

/** Services de l'application pour les images (choix, copie, rattachement, affichage). */
export interface MediaServices {
  /**
   * Fait choisir une image, la copie et la rattache au roman. Renvoie son
   * empreinte, un message d'erreur, ou null si l'auteur a annulé.
   */
  readonly pickImage: () => Promise<{ readonly asset: string } | { readonly error: string } | null>;
  readonly imageSource: ImageSource;
}

export type MediaDialog =
  | { readonly kind: 'table' }
  | {
      readonly kind: 'note';
      readonly position: number | null;
      readonly note: NoteKind;
      readonly text: string;
      readonly formatted: boolean;
    }
  | {
      readonly kind: 'image';
      readonly position: number | null;
      readonly asset: string;
      readonly alt: string;
      readonly caption: string;
    };

const NOTE_CHOICES = [
  { value: 'footnote' as const, label: 'Note de bas de page' },
  { value: 'endnote' as const, label: 'Note de fin' },
];

/** Fenêtre à ouvrir pour la note ou l'image sélectionnée, sinon null. */
export function editDialogFor(editor: Editor): MediaDialog | null {
  const selected = selectedMedia(editor);

  if (selected === null) {
    return null;
  }

  const { attrs } = selected.node;

  if (selected.kind === 'note') {
    const source = String(attrs['source']);
    return {
      kind: 'note',
      position: selected.position,
      note: attrs['kind'] === 'endnote' ? 'endnote' : 'footnote',
      text: noteText(JSON.parse(source) as never[]),
      formatted: source.includes('"marks"'),
    };
  }

  return {
    kind: 'image',
    position: selected.position,
    asset: String(attrs['asset']),
    alt: String(attrs['alt']),
    caption: typeof attrs['caption'] === 'string' ? attrs['caption'] : '',
  };
}

function TableDialog({
  editor,
  onClose,
}: {
  readonly editor: Editor;
  readonly onClose: () => void;
}) {
  const [rows, setRows] = useState('3');
  const [columns, setColumns] = useState('3');
  const [header, setHeader] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const headerId = useId();

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title="Insérer un tableau"
      description="Le tableau est placé après le paragraphe où se trouve le curseur."
      closeLabel="Annuler"
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          const height = Number(rows);
          const width = Number(columns);

          if (
            !Number.isInteger(height) ||
            !Number.isInteger(width) ||
            height < 1 ||
            width < 1 ||
            height > MAX_TABLE_ROWS ||
            width > MAX_TABLE_COLUMNS
          ) {
            setError(
              `De 1 à ${String(MAX_TABLE_ROWS)} lignes et de 1 à ${String(MAX_TABLE_COLUMNS)} colonnes.`,
            );
            return;
          }

          onClose();
          insertTable(editor, height, width, header);
        }}
      >
        <TextField
          label="Nombre de lignes"
          type="number"
          min={1}
          max={MAX_TABLE_ROWS}
          value={rows}
          onChange={(event) => setRows(event.target.value)}
          {...(error === undefined ? {} : { error })}
        />
        <TextField
          label="Nombre de colonnes"
          type="number"
          min={1}
          max={MAX_TABLE_COLUMNS}
          value={columns}
          onChange={(event) => setColumns(event.target.value)}
        />
        <div className="rs-choices__option">
          <input
            id={headerId}
            type="checkbox"
            checked={header}
            onChange={(event) => setHeader(event.target.checked)}
          />
          <label htmlFor={headerId}>Première ligne en en-tête</label>
        </div>
        <Button type="submit">Insérer le tableau</Button>
      </form>
    </Dialog>
  );
}

function NoteDialog({
  editor,
  dialog,
  onClose,
}: {
  readonly editor: Editor;
  readonly dialog: Extract<MediaDialog, { kind: 'note' }>;
  readonly onClose: () => void;
}) {
  const [kind, setKind] = useState<NoteKind>(dialog.note);
  const [text, setText] = useState(dialog.text);
  const [error, setError] = useState<string | undefined>(undefined);
  const editing = dialog.position !== null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={editing ? 'Modifier la note' : 'Insérer une note'}
      description="L’appel de note est placé à l’endroit du curseur. Une ligne correspond à un paragraphe."
      closeLabel="Annuler"
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();

          if (text.trim() === '') {
            setError('Le texte de la note est obligatoire.');
            return;
          }

          onClose();

          if (dialog.position === null) {
            insertNote(editor, kind, text);
          } else {
            updateMedia(editor, dialog.position, noteAttrs(kind, text));
          }
        }}
      >
        <ChoiceGroup legend="Type de note" choices={NOTE_CHOICES} value={kind} onChange={setKind} />
        <TextArea
          label="Texte de la note"
          value={text}
          maxLength={20_000}
          onChange={(event) => setText(event.target.value)}
          {...(dialog.formatted
            ? { hint: 'La mise en forme de cette note sera remplacée par du texte simple.' }
            : {})}
          {...(error === undefined ? {} : { error })}
        />
        <Button type="submit">{editing ? 'Enregistrer la note' : 'Insérer la note'}</Button>
      </form>
    </Dialog>
  );
}

function ImageDialog({
  editor,
  dialog,
  onClose,
}: {
  readonly editor: Editor;
  readonly dialog: Extract<MediaDialog, { kind: 'image' }>;
  readonly onClose: () => void;
}) {
  const [alt, setAlt] = useState(dialog.alt);
  const [caption, setCaption] = useState(dialog.caption);
  const [error, setError] = useState<string | undefined>(undefined);
  const editing = dialog.position !== null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={editing ? 'Modifier l’image' : 'Décrire l’image'}
      description="Le texte alternatif décrit l’image pour les personnes qui ne la voient pas."
      closeLabel="Annuler"
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();

          if (alt.trim() === '') {
            setError('Le texte alternatif est obligatoire.');
            return;
          }

          onClose();

          if (dialog.position === null) {
            insertImage(editor, { asset: dialog.asset, alt: alt.trim(), caption: caption.trim() });
          } else {
            updateMedia(editor, dialog.position, {
              alt: alt.trim(),
              caption: caption.trim() === '' ? null : caption.trim(),
            });
          }
        }}
      >
        <TextField
          label="Texte alternatif"
          value={alt}
          maxLength={1000}
          autoComplete="off"
          onChange={(event) => setAlt(event.target.value)}
          {...(error === undefined ? {} : { error })}
        />
        <TextField
          label="Légende (facultative)"
          value={caption}
          maxLength={2000}
          autoComplete="off"
          onChange={(event) => setCaption(event.target.value)}
        />
        <Button type="submit">{editing ? 'Enregistrer' : 'Insérer l’image'}</Button>
      </form>
    </Dialog>
  );
}

interface MediaState {
  readonly inTable: boolean;
  readonly canNote: boolean;
  readonly selected: 'note' | 'image' | null;
}

function MediaTool({
  label,
  disabled = false,
  onRun,
}: {
  readonly label: string;
  readonly disabled?: boolean;
  readonly onRun: () => void;
}) {
  return (
    <Button
      variant="quiet"
      className="rs-editor__tool"
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onRun}
    >
      {label}
    </Button>
  );
}

export function MediaTools({
  editor,
  editable,
  services,
  dialog,
  setDialog,
}: {
  readonly editor: Editor;
  readonly editable: boolean;
  readonly services: MediaServices | undefined;
  readonly dialog: MediaDialog | null;
  readonly setDialog: (dialog: MediaDialog | null) => void;
}) {
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const state = useEditorState<MediaState>({
    editor,
    selector: ({ editor: current }) => ({
      inTable: isInTable(current.state),
      canNote: canInsertNote(current),
      selected: selectedMedia(current)?.kind ?? null,
    }),
  });
  const close = () => {
    setDialog(null);
  };
  const table = (command: (target: Editor) => boolean) => () => {
    command(editor);
    editor.commands.focus();
  };

  const pick = async () => {
    setFailure(undefined);

    if (services === undefined) {
      return;
    }

    const picked = await services.pickImage();

    if (picked === null) {
      return;
    }

    if ('error' in picked) {
      setFailure(picked.error);
      return;
    }

    setDialog({ kind: 'image', position: null, asset: picked.asset, alt: '', caption: '' });
  };

  return (
    <>
      <div className="rs-editor__toolbar" role="group" aria-label="Insertion">
        <MediaTool
          label="Tableau"
          disabled={!editable}
          onRun={() => setDialog({ kind: 'table' })}
        />
        {services === undefined ? null : (
          <MediaTool label="Image" disabled={!editable} onRun={() => void pick()} />
        )}
        <Button
          variant="quiet"
          className="rs-editor__tool"
          aria-keyshortcuts="Control+Alt+N"
          title="Note (Ctrl + Alt + N)"
          disabled={!editable || !state.canNote}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() =>
            setDialog({
              kind: 'note',
              position: null,
              note: 'footnote',
              text: '',
              formatted: false,
            })
          }
        >
          Note
        </Button>
        {state.selected === null ? null : (
          <MediaTool
            label={state.selected === 'note' ? 'Modifier la note' : 'Modifier l’image'}
            disabled={!editable}
            onRun={() => setDialog(editDialogFor(editor))}
          />
        )}
        {state.inTable ? (
          <>
            <span className="rs-editor__separator" aria-hidden="true" />
            <MediaTool
              label="Ajouter une ligne"
              disabled={!editable}
              onRun={table(tableCommands.addRow)}
            />
            <MediaTool
              label="Ajouter une colonne"
              disabled={!editable}
              onRun={table(tableCommands.addColumn)}
            />
            <MediaTool
              label="Supprimer la ligne"
              disabled={!editable}
              onRun={table(tableCommands.deleteRow)}
            />
            <MediaTool
              label="Supprimer la colonne"
              disabled={!editable}
              onRun={table(tableCommands.deleteColumn)}
            />
            <MediaTool
              label="Supprimer le tableau"
              disabled={!editable}
              onRun={table(tableCommands.deleteTable)}
            />
          </>
        ) : null}
      </div>
      {failure === undefined ? null : (
        <StatusMessage status={{ state: 'error', message: failure }} />
      )}
      {dialog?.kind === 'table' ? <TableDialog editor={editor} onClose={close} /> : null}
      {dialog?.kind === 'note' ? (
        <NoteDialog editor={editor} dialog={dialog} onClose={close} />
      ) : null}
      {dialog?.kind === 'image' ? (
        <ImageDialog editor={editor} dialog={dialog} onClose={close} />
      ) : null}
    </>
  );
}
