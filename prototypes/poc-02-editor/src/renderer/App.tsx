import { useState } from 'react';
import { useManuscriptPagination } from './pagination/useChapterPageOffset';
import { useDebouncedValue } from './utils/useDebouncedValue';

import ChapterSidebar from './components/ChapterSidebar';
import ChapterEditor from './components/ChapterEditor';
import { useManuscript } from './hooks/useManuscript';
import PerformancePanel from './components/PerformancePanel';
import { performanceProbe } from './diagnostics/performanceProbe';

export default function App() {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [chapterToDelete, setChapterToDelete] = useState<string | null>(null);

  const {
    manuscript,
    activeChapter,
    activeChapterId,
    activeChapterIndex,
    chapterStatistics,
    manuscriptStatistics,
    selectChapter,
    addChapter,
    addTestChapter,
    updateChapter,
    deleteChapter,
    moveChapter,
  } = useManuscript();

  function openChapter(id: string): void {
    if (id !== activeChapterId) {
      performanceProbe.markSwitch('chapitre');
    }

    selectChapter(id);
  }

  function loadTestChapter(): void {
    performanceProbe.markSwitch('test-20000');
    setWorkspaceOpen(true);
    addTestChapter();
  }

  // La pagination mesure tout le chapitre : elle ne suit la saisie
  // qu'après une pause, jamais à chaque frappe (CRIT-026).
  const paginatedChapters = useDebouncedValue(manuscript.chapters, 600);

  const pagination = useManuscriptPagination(paginatedChapters, activeChapterIndex, workspaceOpen);

  const pendingChapter = manuscript.chapters.find((chapter) => chapter.id === chapterToDelete);

  function confirmDeletion(): void {
    if (chapterToDelete) {
      deleteChapter(chapterToDelete);
    }

    setChapterToDelete(null);
  }

  return (
    <div className="application">
      <header className="application-header">
        <div className="brand">
          <span className="brand-symbol">RS</span>
          <span>ROMAN STUDIO</span>
        </div>

        {workspaceOpen && (
          <button
            type="button"
            className="view-button sidebar-toggle"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((previous) => !previous)}
          >
            {sidebarOpen ? 'Masquer les chapitres' : 'Afficher les chapitres'}
          </button>
        )}
        <span className="prototype-label">Prototype éditeur</span>
      </header>

      {workspaceOpen && activeChapter ? (
        <main className="workspace">
          {sidebarOpen && (
            <ChapterSidebar
              manuscript={manuscript}
              activeChapterId={activeChapterId}
              onSelect={openChapter}
              onAdd={addChapter}
              onDelete={setChapterToDelete}
              onMove={moveChapter}
              onBack={() => setWorkspaceOpen(false)}
            />
          )}

          <ChapterEditor
            key={activeChapter.id}
            chapter={activeChapter}
            pageOffset={pagination.pageOffset}
            pagination={pagination.active}
            totalPages={pagination.total}
            manuscriptTitle={manuscript.title}
            chapterNumber={activeChapterIndex + 1}
            onTitleChange={(title) => updateChapter(activeChapter.id, { title })}
            onContentChange={(content, richContent) =>
              updateChapter(activeChapter.id, { content, richContent })
            }
          />
        </main>
      ) : (
        <main className="welcome-screen">
          <div className="welcome-logo">RS</div>

          <h1>ROMAN STUDIO</h1>

          <p className="tagline">ÉCRIRE · CRÉER · SUBLIMER</p>

          <div className="welcome-separator" />

          <h2>Bienvenue dans votre atelier d'écriture</h2>

          <p className="welcome-description">
            Donnez vie à vos histoires, chapitre après chapitre.
          </p>

          <button className="primary-button" onClick={() => setWorkspaceOpen(true)}>
            Ouvrir l'atelier d'écriture
          </button>
        </main>
      )}

      <footer className="status-bar">
        <span>
          {window.romanStudio.name} V{window.romanStudio.version}
        </span>

        {workspaceOpen && (
          <div className="editor-statistics">
            <span>Chapitre : {chapterStatistics.words} mots</span>

            <span>{chapterStatistics.characters} caractères</span>

            <span>Roman : {manuscriptStatistics.words} mots</span>
          </div>
        )}

        <span className="status-indicator">
          {workspaceOpen ? 'Brouillon en mémoire — non enregistré' : 'Mode prototype'}
        </span>
      </footer>

      <PerformancePanel onLoadTestChapter={loadTestChapter} />

      {pendingChapter && (
        <div className="modal-overlay">
          <section
            className="confirmation-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
          >
            <h2 id="delete-title">Supprimer le chapitre ?</h2>

            <p id="delete-description">
              Le chapitre « {pendingChapter.title || 'Sans titre'} » et son contenu seront
              supprimés. Cette action ne peut pas encore être annulée.
            </p>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setChapterToDelete(null)}
                autoFocus
              >
                Annuler
              </button>

              <button className="delete-confirm-button" onClick={confirmDeletion}>
                Supprimer
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
