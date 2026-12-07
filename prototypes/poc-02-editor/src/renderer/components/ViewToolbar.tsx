import { useEffect } from 'react';

import { Maximize2, Minimize2, Ruler, RotateCcw } from 'lucide-react';

import { usePageLayout } from '../contexts/PageLayoutContext';

export default function ViewToolbar() {
  const { layout, updateLayout, resetLayout } = usePageLayout();

  useEffect(() => {
    document.body.classList.toggle('roman-focus-mode', layout.focusMode);

    return () => {
      document.body.classList.remove('roman-focus-mode');
    };
  }, [layout.focusMode]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape' && layout.focusMode) {
        updateLayout({ focusMode: false });
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [layout.focusMode, updateLayout]);

  return (
    <div className="view-toolbar">
      <button
        type="button"
        className={layout.showRuler ? 'view-button active' : 'view-button'}
        aria-pressed={layout.showRuler}
        onClick={() =>
          updateLayout({
            showRuler: !layout.showRuler,
          })
        }
      >
        <Ruler size={16} />
        Règle
      </button>

      <button
        type="button"
        className={layout.focusMode ? 'view-button active' : 'view-button'}
        aria-pressed={layout.focusMode}
        onClick={() =>
          updateLayout({
            focusMode: !layout.focusMode,
          })
        }
      >
        {layout.focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}

        {layout.focusMode ? 'Quitter la concentration' : 'Concentration'}
      </button>

      <button type="button" className="view-button" onClick={resetLayout}>
        <RotateCcw size={16} />
        Réinitialiser la vue
      </button>
    </div>
  );
}
