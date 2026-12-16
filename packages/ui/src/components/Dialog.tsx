import * as RadixDialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';

export interface DialogProps {
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  /** Élément qui ouvre la fenêtre (un Button) ; le focus y revient à la fermeture. */
  readonly trigger?: ReactNode;
  readonly title: string;
  readonly description?: string;
  readonly children?: ReactNode;
  /** Libellé du bouton de fermeture. */
  readonly closeLabel?: string;
}

/**
 * Fenêtre de dialogue accessible (Radix ; REQ-FUN-018.02, 024.03) : titre
 * et description annoncés, focus enfermé dans la fenêtre, Échap pour
 * fermer, focus rendu à l'élément qui l'a ouverte.
 */
export function Dialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  closeLabel = 'Fermer',
}: DialogProps) {
  const state = open === undefined ? {} : { open };
  const change = onOpenChange === undefined ? {} : { onOpenChange };

  return (
    <RadixDialog.Root {...state} {...change}>
      {trigger === undefined ? null : <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="rs-dialog__overlay" />
        <RadixDialog.Content
          className="rs-dialog__content"
          {...(description === undefined ? { 'aria-describedby': undefined } : {})}
        >
          <RadixDialog.Title className="rs-dialog__title">{title}</RadixDialog.Title>
          {description === undefined ? null : (
            <RadixDialog.Description>{description}</RadixDialog.Description>
          )}
          {children}
          <div className="rs-dialog__actions">
            <RadixDialog.Close asChild>
              <button type="button" className="rs-button rs-button--secondary">
                {closeLabel}
              </button>
            </RadixDialog.Close>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
