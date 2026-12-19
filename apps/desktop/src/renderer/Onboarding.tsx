import { useEffect, useState, type ReactNode } from 'react';

import { responseSchema } from '@roman-studio/shared';
import { Button, StatusMessage } from '@roman-studio/ui';
import { z } from 'zod';

import { request } from './api.ts';

/**
 * Assistant de premier lancement (L05.04 ; REQ-FUN-005.01 ; L09.04 ;
 * REQ-FUN-076.03) : cinq étapes en français, retour possible, affiché dans
 * la bibliothèque sans bloquer la fenêtre. On y choisit où ranger les
 * romans (tant qu'aucun roman n'existe) et l'on peut ajouter un second
 * dossier de sauvegarde. Seuls des noms de dossier sont affichés, jamais
 * de chemin complet (D46).
 */

const locationSchema = responseSchema(
  z.object({
    name: z.string(),
    isDefault: z.boolean(),
    changeable: z.boolean(),
    moved: z.boolean(),
  }),
);
const chosenSchema = responseSchema(z.object({ name: z.string(), same: z.boolean() }));
const appliedSchema = responseSchema(z.object({ restarting: z.boolean(), name: z.string() }));
const foldersSchema = responseSchema(
  z.object({ local: z.string(), secondary: z.string().nullable() }).loose(),
);

type Status = { readonly state: 'success' | 'error' | 'loading'; readonly message: string };

/** Dernier élément d'un chemin : le nom du dossier. */
const nameOf = (path: string) =>
  path
    .split(/[\\/]/u)
    .filter((part) => part !== '')
    .pop() ?? path;

function LocationStep() {
  const [location, setLocation] = useState<z.infer<typeof locationSchema> | undefined>(undefined);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<Status | undefined>(undefined);

  useEffect(() => {
    void window.romanStudio
      .invoke('location:get', request({}))
      .then((raw) => setLocation(locationSchema.parse(raw)));
  }, []);

  if (location === undefined) {
    return <StatusMessage status={{ state: 'loading', message: 'Chargement…' }} />;
  }

  if (!location.ok) {
    return <StatusMessage status={{ state: 'error', message: location.error.message }} />;
  }

  const { name, isDefault, changeable } = location.data;

  const choose = async () => {
    setStatus(undefined);
    const response = chosenSchema.parse(
      await window.romanStudio.invoke('location:choose', request({})),
    );

    if (response.ok) {
      setChosen(response.data.same ? undefined : response.data.name);
      if (response.data.same) {
        setStatus({ state: 'success', message: 'C’est déjà le dossier de vos romans.' });
      }
    } else if (response.error.code !== 'CANCELLED') {
      setChosen(undefined);
      setStatus({ state: 'error', message: response.error.message });
    }
  };

  const apply = async () => {
    setStatus({ state: 'loading', message: 'Redémarrage de Roman Studio…' });
    const response = appliedSchema.parse(
      await window.romanStudio.invoke('location:apply', request({})),
    );

    if (!response.ok) {
      setStatus({ state: 'error', message: response.error.message });
    }
  };

  return (
    <div className="onboarding__choice" data-testid="onboarding-location">
      <p>
        Dossier actuel : <strong>« {name} »</strong>
        {isDefault ? ' (dans Documents, recommandé)' : ''}.
      </p>
      {changeable ? (
        <>
          <p>
            Vous pouvez en choisir un autre sur cet ordinateur, vide ou déjà utilisé par Roman
            Studio. Ce choix se fait maintenant, avant votre premier roman.
          </p>
          <div className="onboarding__actions">
            <Button variant="secondary" onClick={() => void choose()}>
              Choisir un autre dossier…
            </Button>
          </div>
          {chosen === undefined ? null : (
            <div className="onboarding__actions">
              <p>
                Dossier choisi : <strong>« {chosen} »</strong>
              </p>
              <Button onClick={() => void apply()}>Utiliser ce dossier et redémarrer</Button>
            </div>
          )}
        </>
      ) : (
        <p>Vos romans y sont déjà : ce dossier ne change plus ici.</p>
      )}
      {status === undefined ? null : <StatusMessage status={status} />}
    </div>
  );
}

function BackupStep() {
  const [secondary, setSecondary] = useState<string | null | undefined>(undefined);
  const [status, setStatus] = useState<Status | undefined>(undefined);

  useEffect(() => {
    void window.romanStudio.invoke('backups:folders', request({})).then((raw) => {
      const response = foldersSchema.parse(raw);
      setSecondary(response.ok ? response.data.secondary : null);
    });
  }, []);

  const choose = async () => {
    setStatus(undefined);
    const response = foldersSchema.parse(
      await window.romanStudio.invoke('backups:chooseSecondary', request({})),
    );

    if (response.ok) {
      setSecondary(response.data.secondary);
      if (response.data.secondary !== null) {
        setStatus({ state: 'success', message: 'Second dossier de sauvegarde retenu.' });
      }
    } else if (response.error.code !== 'CANCELLED') {
      setStatus({ state: 'error', message: response.error.message });
    }
  };

  return (
    <div className="onboarding__choice" data-testid="onboarding-backups">
      <p>
        Roman Studio sauvegarde tout votre espace automatiquement : à la fermeture, et une fois par
        jour. Les sauvegardes sont vérifiées avant d’être gardées.
      </p>
      <p>
        Pour plus de sûreté, une copie peut aussi aller dans un second dossier, par exemple sur une
        clé USB ou un disque externe. C’est facultatif et se change dans les Réglages.
      </p>
      {secondary === undefined ? null : secondary === null ? (
        <p>Aucun second dossier.</p>
      ) : (
        <p>
          Second dossier : <strong>« {nameOf(secondary)} »</strong>
        </p>
      )}
      <div className="onboarding__actions">
        <Button variant="secondary" onClick={() => void choose()}>
          {secondary === null || secondary === undefined
            ? 'Choisir un second dossier…'
            : 'Changer de second dossier…'}
        </Button>
      </div>
      {status === undefined ? null : <StatusMessage status={status} />}
    </div>
  );
}

interface Step {
  readonly title: string;
  readonly text: string;
  readonly body?: () => ReactNode;
}

const STEPS: readonly Step[] = [
  {
    title: 'Bienvenue dans Roman Studio',
    text: 'Roman Studio est votre atelier d’écriture : bibliothèque, éditeur, correction et publication de vos romans, réunis dans une seule application.',
  },
  {
    title: 'Vos romans restent sur cet ordinateur',
    text: 'Ils sont enregistrés dans un dossier de cet ordinateur, que vous pouvez choisir à l’étape suivante. Avant chaque mise à jour de l’application, une copie de sécurité y est faite automatiquement.',
  },
  {
    title: 'Où ranger vos romans',
    text: 'Le dossier Documents\\Roman Studio convient à la plupart des auteurs.',
    body: () => <LocationStep />,
  },
  {
    title: 'Sauvegardes',
    text: 'Vos romans sont protégés sans rien faire.',
    body: () => <BackupStep />,
  },
  {
    title: 'Confidentialité : local strict',
    text: 'Aucune donnée ne quitte cet ordinateur sans votre accord explicite. Vous pourrez revoir ce choix dans les Réglages.',
  },
];

/** Étape « Sauvegardes » : reprise après le redémarrage sur un autre dossier. */
const BACKUP_STEP = 3;

export function Onboarding({ onDone }: { readonly onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [moved, setMoved] = useState<string | undefined>(undefined);

  // Premier démarrage sur le dossier choisi : l'assistant reprend après ce choix.
  useEffect(() => {
    void window.romanStudio.invoke('location:get', request({})).then((raw) => {
      const response = locationSchema.parse(raw);

      if (response.ok && response.data.moved) {
        setMoved(response.data.name);
        setStep(BACKUP_STEP);
      }
    });
  }, []);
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
      {moved === undefined ? null : (
        <StatusMessage
          status={{
            state: 'success',
            message: `Vos romans sont désormais rangés dans le dossier « ${moved} ».`,
          }}
        />
      )}
      <h2 id="onboarding-titre">{current?.title}</h2>
      <p>{current?.text}</p>
      {current?.body?.()}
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
