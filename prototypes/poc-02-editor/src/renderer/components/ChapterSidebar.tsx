import type { Manuscript } from '../models/manuscript';
import { getTextStatistics } from '../utils/textStatistics';

interface ChapterSidebarProps {
  manuscript: Manuscript;
  activeChapterId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onBack: () => void;
}

export default function ChapterSidebar({
  manuscript,
  activeChapterId,
  onSelect,
  onAdd,
  onDelete,
  onMove,
  onBack,
}: ChapterSidebarProps) {
  return (
    <aside className="sidebar">
      <button className="secondary-button" onClick={onBack}>
        Retour à l'accueil
      </button>

      <h2>{manuscript.title}</h2>

      <div className="sidebar-heading">
        <p className="sidebar-label">MANUSCRIT</p>

        <button
          className="icon-button"
          title="Ajouter un chapitre"
          aria-label="Ajouter un chapitre"
          onClick={onAdd}
        >
          +
        </button>
      </div>

      <div className="chapter-list">
        {manuscript.chapters.map((chapter, index) => {
          const statistics = getTextStatistics(chapter.content);

          const isActive = chapter.id === activeChapterId;

          return (
            <div key={chapter.id} className={isActive ? 'chapter-card active' : 'chapter-card'}>
              <button
                className="chapter-select"
                onClick={() => onSelect(chapter.id)}
                aria-pressed={isActive}
              >
                <span className="chapter-card-number">Chapitre {index + 1}</span>

                <span className="chapter-card-title">{chapter.title || 'Sans titre'}</span>

                <span className="chapter-card-statistics">{statistics.words} mots</span>
              </button>

              {isActive && (
                <div className="chapter-actions">
                  <button
                    className="icon-button"
                    title="Déplacer vers le haut"
                    aria-label="Déplacer vers le haut"
                    disabled={index === 0}
                    onClick={() => onMove(chapter.id, -1)}
                  >
                    ↑
                  </button>

                  <button
                    className="icon-button"
                    title="Déplacer vers le bas"
                    aria-label="Déplacer vers le bas"
                    disabled={index === manuscript.chapters.length - 1}
                    onClick={() => onMove(chapter.id, 1)}
                  >
                    ↓
                  </button>

                  <button
                    className="icon-button danger-button"
                    title="Supprimer le chapitre"
                    aria-label="Supprimer le chapitre"
                    disabled={manuscript.chapters.length <= 1}
                    onClick={() => onDelete(chapter.id)}
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button className="secondary-button add-chapter-button" onClick={onAdd}>
        + Nouveau chapitre
      </button>

      <p className="chapter-total">{manuscript.chapters.length} chapitre(s)</p>
    </aside>
  );
}
