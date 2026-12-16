// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  applyTheme,
  Button,
  ChoiceGroup,
  Dialog,
  StatusMessage,
  TextArea,
  TextField,
} from '../src/index.ts';

afterEach(() => {
  cleanup();
});

describe('Bouton (L05.01)', () => {
  it('variante et type par défaut ; activable au clavier', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Créer un roman</Button>);

    const button = screen.getByRole('button', { name: 'Créer un roman' });
    expect(button.className).toBe('rs-button rs-button--primary');
    expect(button.getAttribute('type')).toBe('button');

    await user.tab();
    expect(button).toBe(document.activeElement);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe('Champ de texte (L05.01 ; REQ-FUN-018.02)', () => {
  it('libellé relié au champ ; aide et erreur annoncées', () => {
    render(
      <TextField
        label="Titre du roman"
        hint="Visible dans la bibliothèque"
        error="Le titre est vide."
      />,
    );

    const input = screen.getByRole('textbox', { name: 'Titre du roman' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Le titre est vide.');
    const described = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(described.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'Visible dans la bibliothèque',
      'Le titre est vide.',
    ]);
  });

  it('sans erreur : ni aria-invalid ni alerte', () => {
    render(<TextField label="Titre du roman" />);

    expect(
      screen.getByRole('textbox', { name: 'Titre du roman' }).hasAttribute('aria-invalid'),
    ).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Fenêtre de dialogue au clavier (L05.01 ; CA-018.02, CA-024.03)', () => {
  it('ouverte au clavier, libellée, focus enfermé, Échap ferme et rend le focus', async () => {
    const user = userEvent.setup();
    render(
      <Dialog
        title="À propos de Roman Studio"
        description="Application d’écriture, hors ligne."
        trigger={<Button variant="quiet">À propos</Button>}
      >
        <TextField label="Champ fictif" />
      </Dialog>,
    );

    const trigger = screen.getByRole('button', { name: 'À propos' });
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');

    const dialog = screen.getByRole('dialog', { name: 'À propos de Roman Studio' });
    expect(dialog.getAttribute('aria-describedby')).not.toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Le focus ne sort jamais de la fenêtre (aucune impasse, aucune fuite).
    for (let step = 0; step < 6; step += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('bouton « Fermer » : ferme la fenêtre', async () => {
    const user = userEvent.setup();

    function Controlled() {
      const [open, setOpen] = useState(true);
      return <Dialog open={open} onOpenChange={setOpen} title="Fenêtre fictive" />;
    }

    render(<Controlled />);
    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('États chargement, erreur et reprise (L05.01 ; CA-018.03)', () => {
  it('trois états distincts ; l’erreur propose de reprendre l’action', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(
      <StatusMessage status={{ state: 'loading', message: 'Chargement…' }} />,
    );

    const loading = screen.getByRole('status');
    expect(loading.getAttribute('data-state')).toBe('loading');
    expect(loading.getAttribute('aria-busy')).toBe('true');

    rerender(
      <StatusMessage status={{ state: 'error', message: 'Échec du chargement.', onRetry }} />,
    );
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('alert').getAttribute('data-state')).toBe('error');
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(<StatusMessage status={{ state: 'success', message: 'Chargé.' }} />);
    expect(screen.getByRole('status').getAttribute('data-state')).toBe('success');
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('false');
  });
});

describe('Thème appliqué par variables CSS (L05.01 ; CA-018.01)', () => {
  it('jetons posés sur la racine ; un jeton modifié est remplacé partout', () => {
    applyTheme(document.documentElement);
    expect(document.documentElement.style.getPropertyValue('--rs-color-accent')).toBe('#C9A66B');

    applyTheme(document.documentElement, {
      background: '#101622',
      surface: '#1B2636',
      slate: '#26364C',
      accent: '#B08D57',
      text: '#E9D6AD',
      paper: '#F4EFE5',
      success: '#70C89B',
      warning: '#E0B55E',
      error: '#E17D85',
    });
    expect(document.documentElement.style.getPropertyValue('--rs-color-accent')).toBe('#B08D57');
  });
});

describe('Champ multiligne et choix exclusif (L06.01)', () => {
  it('synopsis : libellé relié, erreur annoncée', () => {
    render(<TextArea label="Synopsis" error="Trop long." />);

    const area = screen.getByRole('textbox', { name: 'Synopsis' });
    expect(area.tagName).toBe('TEXTAREA');
    expect(area.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Trop long.');
  });

  it('roman ou nouvelle : groupe légendé, choix au clavier', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChoiceGroup
        legend="Type d’ouvrage"
        value="roman"
        onChange={onChange}
        choices={[
          { value: 'roman', label: 'Roman' },
          { value: 'nouvelle', label: 'Nouvelle' },
        ]}
      />,
    );

    expect(screen.getByRole('group', { name: 'Type d’ouvrage' })).toBeDefined();
    const roman = screen.getByRole('radio', { name: 'Roman' });
    expect((roman as HTMLInputElement).checked).toBe(true);

    await user.tab();
    expect(document.activeElement).toBe(roman);
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('nouvelle');
  });
});
