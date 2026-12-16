import { useId, type InputHTMLAttributes } from 'react';

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'aria-invalid' | 'aria-describedby'
> {
  readonly label: string;
  readonly hint?: string;
  /** Message d'erreur : affiché, annoncé et relié au champ. */
  readonly error?: string;
}

/**
 * Champ de texte avec libellé visible relié au champ, aide et message
 * d'erreur annoncés par les lecteurs d'écran (REQ-FUN-018.02, 018.03).
 */
export function TextField({ label, hint, error, ...props }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-aide`;
  const errorId = `${id}-erreur`;
  const describedBy = [
    hint === undefined ? undefined : hintId,
    error === undefined ? undefined : errorId,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="rs-field">
      <label className="rs-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        {...props}
        id={id}
        className="rs-field__input"
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={describedBy === '' ? undefined : describedBy}
      />
      {hint === undefined ? null : (
        <p id={hintId} className="rs-field__hint">
          {hint}
        </p>
      )}
      {error === undefined ? null : (
        <p id={errorId} className="rs-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
