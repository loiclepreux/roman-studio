import type { ReactNode } from 'react';

import { Button } from './Button.tsx';

export type Status =
  | { readonly state: 'loading'; readonly message: string }
  | { readonly state: 'success'; readonly message: string }
  | { readonly state: 'error'; readonly message: string; readonly onRetry?: () => void };

/**
 * États distincts de chargement, de réussite et d'erreur, annoncés aux
 * lecteurs d'écran ; l'erreur propose de reprendre l'action
 * (REQ-FUN-018.03).
 */
export function StatusMessage({
  status,
  children,
}: {
  readonly status: Status;
  readonly children?: ReactNode;
}) {
  if (status.state === 'error') {
    return (
      <div className="rs-status rs-status--error" role="alert" data-state="error">
        <span>{status.message}</span>
        {status.onRetry === undefined ? null : (
          <Button variant="secondary" onClick={status.onRetry}>
            Réessayer
          </Button>
        )}
        {children}
      </div>
    );
  }

  return (
    <div
      className={`rs-status rs-status--${status.state}`}
      role="status"
      aria-busy={status.state === 'loading'}
      data-state={status.state}
    >
      <span>{status.message}</span>
      {children}
    </div>
  );
}
