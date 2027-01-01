import {
  createContext,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react';

import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';

import { Button } from '@roman-studio/ui';

import {
  addAnchor,
  AnchorTracking,
  anchorRange,
  readAnchors,
  removeAnchor,
  selectionAnchor,
  setAnchorQuiet,
  setAnchors,
  type EditorAnchor,
  type SelectionAnchor,
} from './anchors.ts';
import { blocksToDoc, docToBlocks, type SceneBlock } from './convert.ts';
import { createEditorExtensions, handleHeadingShortcut, moveCurrentBlock } from './extensions.ts';
import { canInsertNote } from './media.ts';
import { revealPassage } from './reveal.ts';
import { editDialogFor, MediaTools, type MediaDialog, type MediaServices } from './MediaTools.tsx';

/** Accès de l'écran Écriture au contenu de l'éditeur. */
export interface SceneEditorHandle {
  /** Blocs RS-DOC du texte affiché, identifiants compris. */
  blocks(): SceneBlock[];
  /** Identifiant du bloc où se trouve le curseur (L06.04 : scinder ici). */
  currentBlockId(): string | null;
  focus(): void;
  /**
   * Montre un passage trouvé (L07.04) : sélectionne la n-ième occurrence
   * du texte visible du bloc, ou, à défaut (note, légende), place le
   * curseur au début du bloc. Faux si le bloc n'est pas dans la scène.
   */
  reveal(target: RevealTarget): boolean;
  /** Passages commentés suivis, à enregistrer avec le texte (L12.05). */
  anchors(): EditorAnchor[];
  /** Passage sélectionné, à commenter (un seul paragraphe). */
  selectionAnchor(): SelectionAnchor;
  /** Commence à suivre un passage (commentaire créé ou rattaché). */
  addAnchor(anchor: EditorAnchor): void;
  removeAnchor(id: string): void;
  /** Surligné ou non (commentaire ouvert ou résolu). */
  setAnchorQuiet(id: string, quiet: boolean): void;
  /** « Aller au passage » : sélectionne et montre le passage ; faux s'il n'est plus suivi. */
  revealAnchor(id: string): boolean;
}

export interface RevealTarget {
  readonly blockId: string;
  readonly query?: string;
  readonly nth?: number;
  readonly matchCase?: boolean;
}

export interface SceneEditorProps {
  /** Blocs enregistrés de la scène ; lus à la création de l'éditeur seulement. */
  readonly blocks: readonly SceneBlock[];
  /** Nom accessible de la zone de texte. */
  readonly label: string;
  /** Appelé à chaque modification du texte par l'auteur. */
  readonly onChange: () => void;
  readonly handle: Ref<SceneEditorHandle>;
  readonly generateId?: () => string;
  /** Faux : texte en lecture seule (chapitre verrouillé, L06.04). */
  readonly editable?: boolean;
  /** Images (L06.05) : sans ces services, l'insertion d'image n'est pas proposée. */
  readonly media?: MediaServices;
  /**
   * Passages commentés de la scène (L12.05), aux positions enregistrées ;
   * lus à la création de l'éditeur seulement, comme les blocs.
   */
  readonly anchors?: readonly EditorAnchor[];
}

/** Texte modifiable : faux, toutes les commandes de mise en forme sont grisées. */
const EditableContext = createContext(true);

interface ToolState {
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly strike: boolean;
  readonly heading: number;
  readonly blockquote: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

function Tool({
  label,
  shortcut,
  pressed,
  disabled = false,
  onRun,
  children,
}: {
  readonly label: string;
  readonly shortcut: string;
  readonly pressed?: boolean;
  readonly disabled?: boolean;
  readonly onRun: () => void;
  readonly children: string;
}) {
  const editable = useContext(EditableContext);

  return (
    <Button
      variant={pressed === true ? 'secondary' : 'quiet'}
      className="rs-editor__tool"
      aria-label={label}
      aria-keyshortcuts={shortcut}
      title={`${label} (${shortcut.replaceAll('Control', 'Ctrl').replaceAll('+', ' + ')})`}
      {...(pressed === undefined ? {} : { 'aria-pressed': pressed })}
      disabled={disabled || !editable}
      // Garder le curseur dans le texte pendant le clic.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onRun}
    >
      {children}
    </Button>
  );
}

function Toolbar({ editor, editable }: { readonly editor: Editor; readonly editable: boolean }) {
  const state = useEditorState<ToolState>({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      underline: current.isActive('underline'),
      strike: current.isActive('strike'),
      heading: [1, 2, 3].find((level) => current.isActive('heading', { level })) ?? 0,
      blockquote: current.isActive('blockquote'),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });
  const run =
    (command: (chain: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>) => () => {
      command(editor.chain().focus()).run();
    };

  return (
    <EditableContext.Provider value={editable}>
      <div className="rs-editor__toolbar" role="group" aria-label="Mise en forme">
        <Tool
          label="Gras"
          shortcut="Control+B"
          pressed={state.bold}
          onRun={run((c) => c.toggleBold())}
        >
          G
        </Tool>
        <Tool
          label="Italique"
          shortcut="Control+I"
          pressed={state.italic}
          onRun={run((c) => c.toggleItalic())}
        >
          I
        </Tool>
        <Tool
          label="Souligné"
          shortcut="Control+U"
          pressed={state.underline}
          onRun={run((c) => c.toggleUnderline())}
        >
          S
        </Tool>
        <Tool
          label="Barré"
          shortcut="Control+Shift+X"
          pressed={state.strike}
          onRun={run((c) => c.toggleStrike())}
        >
          B
        </Tool>
        <span className="rs-editor__separator" aria-hidden="true" />
        {([1, 2, 3] as const).map((level) => (
          <Tool
            key={level}
            label={`Titre ${String(level)}`}
            shortcut={`Control+Alt+${String(level)}`}
            pressed={state.heading === level}
            onRun={run((c) => c.setHeading({ level }))}
          >
            {`Titre ${String(level)}`}
          </Tool>
        ))}
        <Tool label="Paragraphe" shortcut="Control+Alt+0" onRun={run((c) => c.setParagraph())}>
          ¶
        </Tool>
        <Tool
          label="Citation"
          shortcut="Control+Shift+B"
          pressed={state.blockquote}
          onRun={run((c) => c.toggleBlockquote())}
        >
          «»
        </Tool>
        <span className="rs-editor__separator" aria-hidden="true" />
        <Tool
          label="Monter le paragraphe"
          shortcut="Alt+Shift+ArrowUp"
          onRun={() => moveCurrentBlock(editor, 'up')}
        >
          ↑
        </Tool>
        <Tool
          label="Descendre le paragraphe"
          shortcut="Alt+Shift+ArrowDown"
          onRun={() => moveCurrentBlock(editor, 'down')}
        >
          ↓
        </Tool>
        <span className="rs-editor__separator" aria-hidden="true" />
        <Tool
          label="Annuler"
          shortcut="Control+Z"
          disabled={!state.canUndo}
          onRun={run((c) => c.undo())}
        >
          ↶
        </Tool>
        <Tool
          label="Rétablir"
          shortcut="Control+Y"
          disabled={!state.canRedo}
          onRun={run((c) => c.redo())}
        >
          ↷
        </Tool>
      </div>
    </EditableContext.Provider>
  );
}

/**
 * Éditeur d'une scène (L06.02 ; REQ-FUN-029.01, 029.03, 029.04). Une
 * instance par scène : l'historique d'annulation est propre à la scène.
 */
export function SceneEditor({
  blocks,
  label,
  onChange,
  handle,
  generateId,
  editable = true,
  media,
  anchors,
}: SceneEditorProps) {
  const [dialog, setDialog] = useState<MediaDialog | null>(null);
  const editableRef = useRef(editable);
  editableRef.current = editable;
  const newId = generateId ?? (() => crypto.randomUUID());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    extensions: [...createEditorExtensions(newId, media?.imageSource), AnchorTracking],
    content: blocksToDoc(blocks),
    immediatelyRender: true,
    editorProps: {
      attributes: {
        class: 'rs-editor__text',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        spellcheck: 'true',
        lang: 'fr',
      },
    },
    onUpdate: ({ transaction }) => {
      if (transaction.docChanged) {
        onChangeRef.current();
      }
    },
  });

  // Raccourcis lus sur la touche physique (AZERTY, AltGr) : titres,
  // note (Ctrl+Alt+N) ; Entrée sur une note ou une image l'ouvre ; un clic
  // sur un appel de note aussi (L06.05).
  useEffect(() => {
    if (editor === null) {
      return undefined;
    }

    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        handleKeyDown: (_view, event) => {
          if (!editableRef.current) {
            return false;
          }

          if (
            event.ctrlKey &&
            event.altKey &&
            !event.shiftKey &&
            !event.getModifierState('AltGraph') &&
            event.code === 'KeyN'
          ) {
            event.preventDefault();

            if (canInsertNote(editor)) {
              setDialog({
                kind: 'note',
                position: null,
                note: 'footnote',
                text: '',
                formatted: false,
              });
            }

            return true;
          }

          if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey) {
            const opened = editDialogFor(editor);

            if (opened !== null) {
              event.preventDefault();
              setDialog(opened);
              return true;
            }
          }

          return handleHeadingShortcut(editor, event);
        },
        handleClickOn: (_view, _position, node, nodePosition) => {
          if (editableRef.current && node.type.name === 'rsNote') {
            editor.commands.setNodeSelection(nodePosition);
            setDialog(editDialogFor(editor));
            return true;
          }

          return false;
        },
      },
    });
    return undefined;
  }, [editor]);

  // Passages commentés : suivis dès l'ouverture, sur le texte enregistré.
  const initialAnchors = useRef(anchors);

  useEffect(() => {
    if (editor !== null && initialAnchors.current !== undefined) {
      setAnchors(editor, initialAnchors.current);
      initialAnchors.current = undefined;
    }
  }, [editor]);

  // Lecture seule : ni frappe, ni mise en forme, annoncée aux lecteurs d'écran.
  useEffect(() => {
    if (editor === null) {
      return;
    }

    editor.setEditable(editable, false);
    editor.view.dom.setAttribute('aria-readonly', String(!editable));
  }, [editor, editable]);

  useImperativeHandle(
    handle,
    () => ({
      blocks: () => (editor === null ? [] : docToBlocks(editor.getJSON(), newId)),
      currentBlockId: () => {
        if (editor === null) {
          return null;
        }

        const { doc, selection } = editor.state;
        const id: unknown = doc.child(selection.$from.index(0)).attrs['blockId'];
        return typeof id === 'string' ? id : null;
      },
      focus: () => editor?.commands.focus('end'),
      reveal: (target) => (editor === null ? false : revealPassage(editor, target)),
      anchors: () => (editor === null ? [] : readAnchors(editor.state)),
      selectionAnchor: () =>
        editor === null ? { ok: false, reason: 'empty' } : selectionAnchor(editor.state),
      addAnchor: (anchor) => {
        if (editor !== null) {
          addAnchor(editor, anchor);
        }
      },
      removeAnchor: (id) => {
        if (editor !== null) {
          removeAnchor(editor, id);
        }
      },
      setAnchorQuiet: (id, quiet) => {
        if (editor !== null) {
          setAnchorQuiet(editor, id, quiet);
        }
      },
      revealAnchor: (id) => {
        const range = editor === null ? null : anchorRange(editor.state, id);

        if (editor === null || range === null) {
          return false;
        }

        editor.view.dispatch(
          editor.state.tr
            .setSelection(TextSelection.create(editor.state.doc, range.from, range.to))
            .scrollIntoView(),
        );
        editor.view.focus();
        return true;
      },
    }),
    [editor, newId],
  );

  if (editor === null) {
    return null;
  }

  return (
    <div className="rs-editor">
      <Toolbar editor={editor} editable={editable} />
      <MediaTools
        editor={editor}
        editable={editable}
        services={media}
        dialog={dialog}
        setDialog={setDialog}
      />
      <EditorContent editor={editor} />
    </div>
  );
}
