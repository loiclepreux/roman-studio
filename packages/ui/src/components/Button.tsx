import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
}

/** Bouton Royal Midnight : principal (or), secondaire ou discret. */
export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  const classes = ['rs-button', `rs-button--${variant}`, className].filter(Boolean).join(' ');

  return <button {...props} type={type} className={classes} />;
}
