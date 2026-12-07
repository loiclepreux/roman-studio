import { usePageLayout } from '../contexts/PageLayoutContext';

import type { PageHeaderSettings } from '../models/pageLayout';

export default function HeaderSettings() {
  const { layout, updateLayout } = usePageLayout();
  const { header } = layout;

  function update(changes: Partial<PageHeaderSettings>): void {
    updateLayout({
      header: {
        ...header,
        ...changes,
      },
    });
  }

  return (
    <details className="header-settings">
      <summary>En-têtes</summary>

      <div className="header-settings-panel">
        <label>
          <input
            type="checkbox"
            checked={header.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          Activer les en-têtes
        </label>

        <label>
          Contenu
          <select
            value={header.mode}
            onChange={(event) =>
              update({
                mode: event.target.value as PageHeaderSettings['mode'],
              })
            }
          >
            <option value="custom">Texte personnalisé</option>
            <option value="manuscript">Titre du roman</option>
            <option value="chapter">Titre du chapitre</option>
            <option value="combined">Roman et chapitre</option>
          </select>
        </label>

        {header.mode === 'custom' && (
          <label>
            Texte
            <input
              type="text"
              maxLength={200}
              value={header.text}
              placeholder="Votre en-tête..."
              onChange={(event) => update({ text: event.target.value })}
            />
          </label>
        )}

        <label>
          Alignement
          <select
            value={header.alignment}
            onChange={(event) =>
              update({
                alignment: event.target.value as PageHeaderSettings['alignment'],
              })
            }
          >
            <option value="left">Gauche</option>
            <option value="center">Centre</option>
            <option value="right">Droite</option>
          </select>
        </label>

        <label>
          Police
          <select
            value={header.fontFamily}
            onChange={(event) => update({ fontFamily: event.target.value })}
          >
            {['Georgia', 'Times New Roman', 'Garamond', 'Arial', 'Calibri', 'Verdana'].map(
              (font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ),
            )}
          </select>
        </label>

        <label>
          Taille
          <select
            value={header.fontSize}
            onChange={(event) => update({ fontSize: Number(event.target.value) })}
          >
            {[8, 9, 10, 11, 12, 14, 16].map((size) => (
              <option key={size} value={size}>
                {size} pt
              </option>
            ))}
          </select>
        </label>

        <label>
          <input
            type="checkbox"
            checked={header.separator}
            onChange={(event) => update({ separator: event.target.checked })}
          />
          Séparateur horizontal
        </label>

        <label>
          <input
            type="checkbox"
            checked={header.hideFirstPage}
            onChange={(event) => update({ hideFirstPage: event.target.checked })}
          />
          Masquer sur la première page du chapitre
        </label>
      </div>
    </details>
  );
}
