import { usePageLayout } from '../contexts/PageLayoutContext';

import type { PageFooterSettings } from '../models/pageLayout';

export default function FooterSettings() {
  const { layout, updateLayout } = usePageLayout();
  const { footer } = layout;

  function update(changes: Partial<PageFooterSettings>): void {
    updateLayout({
      footer: {
        ...footer,
        ...changes,
      },
    });
  }

  return (
    <details className="header-settings">
      <summary>Pieds de page</summary>

      <div className="header-settings-panel">
        <label>
          <input
            type="checkbox"
            checked={footer.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          Activer les pieds de page
        </label>

        <label>
          Contenu
          <select
            value={footer.mode}
            onChange={(event) =>
              update({
                mode: event.target.value as PageFooterSettings['mode'],
              })
            }
          >
            <option value="number">Numéro de page</option>
            <option value="custom">Texte personnalisé</option>
            <option value="manuscript">Titre du roman</option>
            <option value="chapter">Titre du chapitre</option>
            <option value="custom-number">Texte et numéro</option>
          </select>
        </label>

        {(footer.mode === 'custom' || footer.mode === 'custom-number') && (
          <label>
            Texte
            <input
              type="text"
              maxLength={200}
              value={footer.text}
              placeholder="Votre pied de page..."
              onChange={(event) => update({ text: event.target.value })}
            />
          </label>
        )}

        <label>
          Alignement
          <select
            value={footer.alignment}
            onChange={(event) =>
              update({
                alignment: event.target.value as PageFooterSettings['alignment'],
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
            value={footer.fontFamily}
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
            value={footer.fontSize}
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
            checked={footer.separator}
            onChange={(event) => update({ separator: event.target.checked })}
          />
          Séparateur horizontal
        </label>

        <label>
          <input
            type="checkbox"
            checked={footer.hideFirstPage}
            onChange={(event) => update({ hideFirstPage: event.target.checked })}
          />
          Masquer sur la première page du chapitre
        </label>
      </div>
    </details>
  );
}
