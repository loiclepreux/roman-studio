import type { ChapterPagination } from '../pagination/useChapterPageOffset';
import { resolveMargins } from '../pagination/pageMetrics';
import MarginSettings from './MarginSettings';
import { createDocument, createEditorExtensions } from '../pagination/editorSchema';
import FooterSettings from './FooterSettings';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { EditorContent, useEditor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

import EditorToolbar from './EditorToolbar';
import TypographyToolbar from './TypographyToolbar';
import ParagraphToolbar from './ParagraphToolbar';
import HeaderSettings from './HeaderSettings';
import HorizontalRuler from './HorizontalRuler';
import ViewToolbar from './ViewToolbar';
import PaginationToolbar from './PaginationToolbar';
import PaginationStatus from './PaginationStatus';
import PageMap from './PageMap';
import PaginatedPreview from './PaginatedPreview';

import { usePageLayout } from '../contexts/PageLayoutContext';
import { performanceProbe } from '../diagnostics/performanceProbe';

import { paperFormats } from '../models/pageLayout';

import type { PaperFormat } from '../models/pageLayout';

interface RichTextEditorProps {
  pageOffset: number;
  pagination: ChapterPagination | undefined;
  totalPages: number;
  manuscriptTitle: string;
  chapterTitle: string;
  content: string;
  richContent?: JSONContent | undefined;
  onChange: (content: string, richContent: JSONContent) => void;
  children: ReactNode;
}

const CHANGE_DELAY_MS = 250;

export default function RichTextEditor({
  content,
  richContent,
  pageOffset,
  pagination,
  totalPages,
  manuscriptTitle,
  chapterTitle,
  onChange,
  children,
}: RichTextEditorProps) {
  const { layout, updateLayout } = usePageLayout();
  const [previewMode, setPreviewMode] = useState(false);

  const [ribbonTab, setRibbonTab] = useState<'home' | 'insert' | 'layout' | 'view'>('home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.ctrlKey && event.key === 'F1') {
        event.preventDefault();
        setRibbonCollapsed((previous) => !previous);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { paperFormat, margin, zoom, showRuler } = layout;

  const pendingChange = useRef<number | null>(null);
  const latestOnChange = useRef(onChange);
  latestOnChange.current = onChange;

  function emitChange(doc: ProseMirrorNode): void {
    const text = doc.textBetween(0, doc.content.size, '\n', (node) =>
      node.type.name === 'hardBreak' ? '\n' : '',
    );
    latestOnChange.current(text, doc.toJSON() as JSONContent);
  }

  const format = paperFormats[paperFormat];
  const margins = resolveMargins(layout, pageOffset + 1);

  const editor = useEditor({
    extensions: createEditorExtensions(),

    content: richContent ?? createDocument(content),

    editorProps: {
      attributes: {
        class: 'rich-text-content',
        spellcheck: 'false',
        'aria-label': 'Contenu du chapitre',
      },
    },

    // La saisie ne déclenche aucun travail dans l'application : le contenu
    // n'est transmis qu'après une courte pause (CRIT-026).
    onUpdate: ({ editor }) => {
      if (pendingChange.current !== null) {
        window.clearTimeout(pendingChange.current);
      }

      pendingChange.current = window.setTimeout(() => {
        pendingChange.current = null;
        emitChange(editor.state.doc);
      }, CHANGE_DELAY_MS);
    },
  });

  // Ne jamais perdre les dernières frappes lors d'un changement de chapitre.
  useEffect(() => {
    return () => {
      if (pendingChange.current !== null && editor) {
        window.clearTimeout(pendingChange.current);
        pendingChange.current = null;
        emitChange(editor.state.doc);
      }
    };
  }, [editor]);

  useEffect(() => {
    if (editor) {
      performanceProbe.editorReady();
    }
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <div className="rich-editor-workspace">
      <div className="editor-controls compact-ribbon">
        <div className="ribbon-tabs" role="group" aria-label="Ruban d’outils">
          {(
            [
              ['home', 'Accueil'],
              ['insert', 'Insertion'],
              ['layout', 'Mise en page'],
              ['view', 'Affichage'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={ribbonTab === id ? 'ribbon-tab active' : 'ribbon-tab'}
              aria-pressed={ribbonTab === id}
              onClick={() => {
                setRibbonTab(id);
                setRibbonCollapsed(false);
              }}
            >
              {label}
            </button>
          ))}
          {layout.focusMode && (
            <button
              type="button"
              className="ribbon-tab"
              onClick={() => updateLayout({ focusMode: false })}
            >
              Quitter la concentration
            </button>
          )}
          <button
            type="button"
            className="ribbon-toggle"
            aria-expanded={!ribbonCollapsed}
            title="Replier ou déplier le ruban (Ctrl + F1)"
            onClick={() => setRibbonCollapsed((previous) => !previous)}
          >
            {ribbonCollapsed ? 'Déplier ▾' : 'Replier ▴'}
          </button>
        </div>
        <div className="ribbon-content" hidden={ribbonCollapsed || layout.focusMode}>
          <div hidden={ribbonTab !== 'home'}>
            <TypographyToolbar editor={editor} />
            <EditorToolbar editor={editor} />
          </div>
          <div hidden={ribbonTab !== 'insert'}>
            <PaginationToolbar editor={editor} />
          </div>
          <div hidden={ribbonTab !== 'layout'}>
            <div className="page-settings">
              <label>
                Format
                <select
                  value={paperFormat}
                  onChange={(event) =>
                    updateLayout({
                      paperFormat: event.target.value as PaperFormat,
                    })
                  }
                >
                  {Object.entries(paperFormats).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Marges
                <select
                  disabled={layout.mirrorMargins}
                  value={margin}
                  onChange={(event) =>
                    updateLayout({
                      margin: Number(event.target.value),
                    })
                  }
                >
                  {[10, 15, 20, 25, 30].map((value) => (
                    <option key={value} value={value}>
                      {value} mm
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <ParagraphToolbar editor={editor} />
            <MarginSettings />
            <HeaderSettings />
            <FooterSettings />
            <details className="header-settings">
              <summary>Numérotation</summary>
              <div className="header-settings-panel">
                <label>
                  <input
                    type="checkbox"
                    checked={layout.continuousNumbering}
                    onChange={(event) =>
                      updateLayout({ continuousNumbering: event.target.checked })
                    }
                  />{' '}
                  Numérotation continue
                </label>
                <label>
                  Numéro de départ{' '}
                  <input
                    type="number"
                    min={1}
                    max={999999}
                    value={layout.firstPageNumber}
                    onChange={(event) => {
                      const n = event.target.valueAsNumber;
                      if (Number.isInteger(n) && n >= 1 && n <= 999999)
                        updateLayout({ firstPageNumber: n });
                    }}
                  />
                </label>
              </div>
            </details>
            <label className="pagination-protection">
              <input
                type="checkbox"
                checked={layout.protectWidowsAndOrphans}
                onChange={(event) =>
                  updateLayout({
                    protectWidowsAndOrphans: event.target.checked,
                  })
                }
              />
              Veuves et orphelines
            </label>
          </div>
          <div hidden={ribbonTab !== 'view'}>
            <ViewToolbar />
          </div>
        </div>
      </div>

      <div className="paper-scroll-area">
        <div
          className="paper-layout"
          style={
            previewMode
              ? {
                  position: 'absolute',
                  visibility: 'hidden',
                  pointerEvents: 'none',
                }
              : undefined
          }
          inert={previewMode}
        >
          {showRuler && (
            <HorizontalRuler
              editor={editor}
              width={format.width}
              leftMargin={margins.left}
              rightMargin={margins.right}
              zoom={zoom}
            />
          )}

          <article
            className="manuscript-page formatted-paper"
            style={{
              width: `${format.width}mm`,
              minHeight: `${format.height}mm`,
              padding: `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
              zoom: zoom / 100,
            }}
          >
            {children}

            <EditorContent editor={editor} />
          </article>
        </div>

        {previewMode && (
          <PaginatedPreview
            pageOffset={pageOffset}
            manuscriptTitle={manuscriptTitle}
            chapterTitle={chapterTitle}
            pagination={pagination}
          />
        )}
      </div>
      <div className="editor-bottom-bar">
        <PaginationStatus count={pagination?.pages.length} total={totalPages} />
        <PageMap pages={pagination?.pages ?? []} pageOffset={pageOffset} />
        <div className="preview-mode-toolbar">
          <button
            type="button"
            className={previewMode ? 'view-button' : 'view-button active'}
            aria-pressed={!previewMode}
            onClick={() => setPreviewMode(false)}
          >
            Rédaction
          </button>

          <button
            type="button"
            className={previewMode ? 'view-button active' : 'view-button'}
            aria-pressed={previewMode}
            onClick={() => setPreviewMode(true)}
          >
            Aperçu livre
          </button>
        </div>
        <div className="zoom-controls">
          <button
            type="button"
            className="icon-button"
            aria-label="Réduire le zoom"
            disabled={zoom <= 50}
            onClick={() =>
              updateLayout({
                zoom: Math.max(50, zoom - 10),
              })
            }
          >
            −
          </button>

          <input
            type="range"
            min={50}
            max={150}
            step={10}
            value={zoom}
            aria-label="Zoom du manuscrit"
            onChange={(event) =>
              updateLayout({
                zoom: Number(event.target.value),
              })
            }
          />

          <button
            type="button"
            className="icon-button"
            aria-label="Augmenter le zoom"
            disabled={zoom >= 150}
            onClick={() =>
              updateLayout({
                zoom: Math.min(150, zoom + 10),
              })
            }
          >
            +
          </button>

          <button
            type="button"
            className="typography-reset"
            title="Réinitialiser le zoom"
            onClick={() => updateLayout({ zoom: 100 })}
          >
            {zoom} %
          </button>
        </div>
      </div>
    </div>
  );
}
