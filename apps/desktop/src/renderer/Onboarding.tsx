import { useState } from 'react';

import { Button } from '@roman-studio/ui';

/**
 * Assistant de premier lancement (L05.04 ; REQ-FUN-005.01) : trois étapes
 * en français, retour possible, affiché dans la bibliothèque sans bloquer
 * la fenêtre.
 */
const STEPS = [
  {
    title: 'Bienvenue dans Roman Studio',
    text: 'Roman Studio est votre atelier d’écriture : bibliothèque, éditeur, correction et publication de vos romans, réunis dans une seule application.',
  },
  {
    title: 'Vos romans restent sur cet ordinateur',
    text: 'Ils sont enregistrés dans le dossier Documents\\Roman Studio. Avant chaque mise à jour de l’application, une copie de sécurité y est faite automatiquement.',
  },
  {
    title: 'Confidentialité : local strict',
    text: 'Aucune donnée ne quitte cet ordinateur sans votre accord explicite. Vous pourrez revoir ce choix dans les Réglages.',
  },
] as const;

export function Onboarding({ onDone }: { readonly onDone: () => void }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step] ?? STEPS[0];
  const last = step === STEPS.length - 1;

  return (
    <section
      className="panel onboarding"
      aria-labelledby="onboarding-titre"
      data-testid="onboarding"
    >
      <p className="onboarding__step">
        Étape {step + 1} sur {STEPS.length}
      </p>
      <h2 id="onboarding-titre">{current.title}</h2>
      <p>{current.text}</p>
      <div className="onboarding__actions">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Précédent
        </Button>
        {last ? (
          <Button onClick={onDone}>Terminer</Button>
        ) : (
          <Button onClick={() => setStep(step + 1)}>Suivant</Button>
        )}
        {last ? null : (
          <Button variant="quiet" onClick={onDone}>
            Passer
          </Button>
        )}
      </div>
    </section>
  );
}
