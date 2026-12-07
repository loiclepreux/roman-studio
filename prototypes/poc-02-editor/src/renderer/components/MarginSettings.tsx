import { usePageLayout } from '../contexts/PageLayoutContext';

const controls = [
  { key: 'innerMargin', label: 'Intérieure' },
  { key: 'outerMargin', label: 'Extérieure' },
  { key: 'topMargin', label: 'Supérieure' },
  { key: 'bottomMargin', label: 'Inférieure' },
] as const;

export default function MarginSettings() {
  const { layout, updateLayout } = usePageLayout();

  return (
    <details className="header-settings">
      <summary>Marges du livre</summary>

      <div className="header-settings-panel">
        <label>
          <input
            type="checkbox"
            checked={layout.mirrorMargins}
            onChange={(event) =>
              updateLayout({
                mirrorMargins: event.target.checked,
              })
            }
          />
          Activer les marges miroir
        </label>

        {layout.mirrorMargins &&
          controls.map(({ key, label }) => (
            <label key={key}>
              {label}

              <select
                value={layout[key]}
                onChange={(event) =>
                  updateLayout({
                    [key]: Number(event.target.value),
                  })
                }
              >
                {Array.from({ length: 7 }, (_, index) => 10 + index * 5).map((value) => (
                  <option key={value} value={value}>
                    {value} mm
                  </option>
                ))}
              </select>
            </label>
          ))}
      </div>
    </details>
  );
}
