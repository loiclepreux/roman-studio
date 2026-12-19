import { useCallback, useEffect, useId, useState } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, ChoiceGroup, StatusMessage } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

/**
 * Réglages « Exportation » (L09.03 ; REQ-FUN-056.01) : styles sémantiques
 * globaux, valables pour tous les romans, en Word comme en PDF. La police
 * reste Noto Serif (seule licence vérifiée). Ces réglages servent à la
 * prochaine exportation préparée.
 */

const styleSchema = z.object({
  font: z.literal('Noto Serif'),
  size: z.number().int(),
  lineSpacing: z.number(),
  chapterTitleSize: z.number().int(),
  sceneTitleSize: z.number().int(),
  chapterOnNewPage: z.boolean(),
  pageNumbers: z.boolean(),
  sceneSeparator: z.string(),
});

type Style = z.infer<typeof styleSchema>;

const loadSchema = responseSchema(z.object({ style: styleSchema, defaults: styleSchema }));
const saveSchema = responseSchema(z.object({ style: styleSchema }));

const range = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_value, index) => low + index);

const SPACINGS = [
  { value: '1', label: 'Simple' },
  { value: '1.15', label: '1,15' },
  { value: '1.5', label: '1,5' },
  { value: '2', label: 'Double' },
] as const;

const SEPARATORS = [
  { value: '* * *', label: '* * *' },
  { value: '#', label: '#' },
  { value: '• • •', label: '• • •' },
] as const;

function SizeSelect({
  label,
  low,
  high,
  value,
  onChange,
}: {
  readonly label: string;
  readonly low: number;
  readonly high: number;
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  const id = useId();

  return (
    <div className="rs-field">
      <label className="rs-field__label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="rs-field__input"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {range(low, high).map((size) => (
          <option key={size} value={size}>
            {size} pt
          </option>
        ))}
      </select>
    </div>
  );
}

export function ExportStylesPanel() {
  const [style, setStyle] = useState<Style | undefined>(undefined);
  const [defaults, setDefaults] = useState<Style | undefined>(undefined);
  const [status, setStatus] = useState<
    { readonly state: 'success' | 'error'; readonly message: string } | undefined
  >(undefined);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    void window.romanStudio.invoke('exports:style', request({})).then((raw) => {
      const response = loadSchema.parse(raw);

      if (response.ok) {
        setStyle(response.data.style);
        setDefaults(response.data.defaults);
      } else {
        setStatus({ state: 'error', message: response.error.message });
      }
    });
  }, []);

  useEffect(load, [load]);

  const update = (change: Partial<Style>) => {
    setStatus(undefined);
    setStyle((current) => (current === undefined ? current : { ...current, ...change }));
  };

  const save = async () => {
    if (style === undefined) return;

    setBusy(true);
    const response = saveSchema.parse(
      await window.romanStudio.invoke('exports:setStyle', request({ style })),
    );
    setBusy(false);

    if (response.ok) {
      setStyle(response.data.style);
      setStatus({ state: 'success', message: 'Réglages d’exportation enregistrés.' });
    } else {
      setStatus({ state: 'error', message: response.error.message });
    }
  };

  return (
    <section className="panel" aria-labelledby="exportation-titre" data-testid="export-styles">
      <h2 id="exportation-titre">Exportation</h2>
      <p>
        Styles des documents Word et PDF, pour tous les romans. Police : Noto Serif. Ils servent à
        la prochaine exportation.
      </p>
      {style === undefined ? (
        status === undefined ? (
          <StatusMessage status={{ state: 'loading', message: 'Chargement…' }} />
        ) : null
      ) : (
        <form
          className="form export-styles"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <SizeSelect
            label="Titre de chapitre"
            low={16}
            high={28}
            value={style.chapterTitleSize}
            onChange={(value) => update({ chapterTitleSize: value })}
          />
          <SizeSelect
            label="Titre de scène"
            low={12}
            high={20}
            value={style.sceneTitleSize}
            onChange={(value) => update({ sceneTitleSize: value })}
          />
          <SizeSelect
            label="Corps du texte"
            low={10}
            high={14}
            value={style.size}
            onChange={(value) => update({ size: value })}
          />
          <ChoiceGroup
            legend="Interligne"
            choices={SPACINGS}
            value={String(style.lineSpacing)}
            onChange={(value) => update({ lineSpacing: Number(value) })}
          />
          <ChoiceGroup
            legend="Séparateur de scène"
            choices={SEPARATORS}
            value={style.sceneSeparator}
            onChange={(value) => update({ sceneSeparator: value })}
          />
          <label className="export__option">
            <input
              type="checkbox"
              checked={style.chapterOnNewPage}
              onChange={(event) => update({ chapterOnNewPage: event.target.checked })}
            />
            Chaque chapitre sur une nouvelle page
          </label>
          <label className="export__option">
            <input
              type="checkbox"
              checked={style.pageNumbers}
              onChange={(event) => update({ pageNumbers: event.target.checked })}
            />
            Numéros de page
          </label>
          <div className="export__actions">
            <Button type="submit" disabled={busy}>
              Enregistrer
            </Button>
            <Button
              variant="secondary"
              disabled={busy || defaults === undefined}
              onClick={() => {
                if (defaults !== undefined) update(defaults);
              }}
            >
              Valeurs par défaut
            </Button>
          </div>
        </form>
      )}
      {status === undefined ? null : <StatusMessage status={status} />}
    </section>
  );
}
