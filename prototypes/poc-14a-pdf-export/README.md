# POC-14A — Exportation PDF A5 simple, locale et validée

Prototype du lot L02, sur **données exclusivement fictives**.

Il vérifie qu'une révision déterminée d'un manuscrit RS-DOC peut être
exportée en PDF A5 (profil `PDF-A5-SIMPLE-V1`) sans perte silencieuse :
rapport de compatibilité **avant** confirmation, rendu par un Chromium
isolé, validation par un oracle **indépendant du moteur**, publication
sans jamais écraser ni perdre un fichier existant sans autorisation.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Critères : [`docs/criteria.md`](docs/criteria.md) — 153 critères
- Essais : [`docs/tests.md`](docs/tests.md) ; traçabilité : [`docs/traceability.md`](docs/traceability.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Chaîne de traitement

```text
révision RS-DOC + annexe + ressources ──► instantané figé (source.json, empreintes)
   │  destination contrôlée (PATH-001..020), état du fichier existant relevé
   ▼
analyse : inventaire N1–N4, limitations localisées, polices (couverture,
licence), ressources (intégrité, format réel, pixels bornés avant décodage)
   ▼
rapport JSON + jeton lié (source, profil, limitations, destination)
   │ confirmation explicite (+ remplacement autorisé, + limitations acceptées)
   ▼  revérification : révision, ressources, jeton, destination
dossier de travail privé : modèle typé ─► HTML/CSS paginé (A5, polices
incorporées en data:) ─► Electron/Chromium isolé (sans JavaScript, sans
réseau, sans Node.js, sans IPC) ─► printToPDF ─► pdf-lib (métadonnées)
   ▼
nom.pdf.<id>.partial (même dossier) ─► worker de validation (garde réseau) :
structure, sécurité, métadonnées, confidentialité, pages, texte et ordre
reconstruits depuis les glyphes (T1–T7), marques, géométrie (G1), rendu
   ▼  revérification de la destination juste avant publication
publication : lien sans écrasement, ou remplacement autorisé avec
conservation du fichier précédent ─► vérification finale ─► COMPLETED
```

Cycle de vie, journal et récupération : modules de POC-01B, indépendants
du format, réutilisés tels quels.

## Commandes

Depuis la racine du dépôt (fenêtre non administrateur) :

```bash
pnpm run check                                                  # essais compris
pnpm --filter @roman-studio/poc-14a-pdf-export dev NAT-005      # démonstration
pnpm --filter @roman-studio/poc-14a-pdf-export bench:small      # mesures rapides
pnpm --filter @roman-studio/poc-14a-pdf-export bench            # PERF-001..006, NAT-009/010, annulation
pnpm --filter @roman-studio/poc-14a-pdf-export pdf:outputs      # NAT-001..010 pour lecteur externe
powershell.exe -ExecutionPolicy Bypass -File prototypes/poc-14a-pdf-export/scripts/reader-check.ps1
```

`POC14A_REPETITIONS=3 pnpm exec vitest run prototypes/poc-14a-pdf-export`
réduit les campagnes répétées (10 par défaut, conforme au protocole).
Si `pnpm install` n'a pas téléchargé Electron :
`node node_modules/electron/install.js` dans le dossier du prototype.

## Structure

```text
src/config.ts        profil, limites MAX-001..010, tolérances, page A5
src/fonts.ts         Noto Serif (OFL), couverture, licence d'incorporation, police complémentaire
src/analyze.ts       rapport de compatibilité, ressources, polices, jeton de confirmation
src/model.ts         modèle intermédiaire typé (chapitres, scènes, listes, tableaux, figures)
src/html.ts          HTML/CSS paginé, texte échappé, politique de sécurité du contenu
src/render.ts        lancement d'Electron, délai, annulation ; renderer/main.cjs : rendu isolé
src/engine.ts        HTML → PDF, limites, réécriture des métadonnées
src/extract.ts       glyphes, couleurs, découpes, filets et images depuis pdf.js
src/expected.ts      oracle indépendant (texte attendu, bidirectionnel, pages blanches)
src/validate.ts      validateur indépendant (structure, sécurité, texte, géométrie, rendu)
src/pages.ts         inspection des pages en parallèle (worker threads)
src/paths.ts         politique de destination (PATH-001..020)
src/service.ts       préparation, confirmation, validation en worker, publication, annulation
src/recovery.ts      récupération POC-01B + suppression des dossiers de travail
fixtures/generators/pdf.ts   NAT-001..010 (images décodables), outils de variantes
scripts/             mesures, sorties PDF, contrôle par le moteur PDF de Windows
```

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
