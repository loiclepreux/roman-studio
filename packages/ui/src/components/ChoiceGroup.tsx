import { useId } from 'react';

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface ChoiceGroupProps<T extends string> {
  readonly legend: string;
  readonly choices: readonly Choice<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}

/**
 * Choix exclusif (boutons radio natifs dans un groupe légendé) : flèches
 * du clavier, annonce du groupe et de l'option par les lecteurs d'écran
 * (L06.01).
 */
export function ChoiceGroup<T extends string>({
  legend,
  choices,
  value,
  onChange,
}: ChoiceGroupProps<T>) {
  const name = useId();

  return (
    <fieldset className="rs-choices">
      <legend className="rs-field__label">{legend}</legend>
      {choices.map((choice) => (
        <label key={choice.value} className="rs-choices__option">
          <input
            type="radio"
            name={name}
            value={choice.value}
            checked={choice.value === value}
            onChange={() => onChange(choice.value)}
          />
          {choice.label}
        </label>
      ))}
    </fieldset>
  );
}
