# POC-01B — Exportation DOCX locale, validée et non destructive

Prototype du lot L02, sur **données exclusivement fictives**.

Il vérifie qu'une révision déterminée d'un manuscrit RS-DOC (et son
annexe D14 : tableaux, illustrations, notes, commentaires, liens) peut
être exportée en document Word sans perte silencieuse : rapport de
compatibilité **avant** confirmation, génération et validation
indépendante dans un worker, publication sans jamais écraser ni perdre
un fichier existant sans autorisation explicite.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Chaîne de traitement

```text
révision RS-DOC + annexe + ressources ──► instantané figé (source.json, empreintes)
   │  destination contrôlée (PATH-001..020), état du fichier existant relevé
   ▼
analyse de compatibilité : inventaire N1–N4, limitations localisées,
ressources contrôlées (intégrité, format réel, métadonnées privées retirées)
   ▼
rapport JSON versionné + jeton lié (source, profil, limitations, destination)
   │ confirmation explicite (+ autorisation de remplacement si le fichier existe)
   ▼  revérification : révision, ressources, jeton, destination, verrou Word
worker (garde réseau) : génération `docx` ─► nom.docx.<id>.partial (même dossier)
   ─► validation indépendante (lecteur POC-01A) : ZIP, OOXML, contenu actif,
      métadonnées, confidentialité, texte, marques, structure, cellules,
      notes, commentaires, illustrations, liens
   ▼  revérification de la destination juste avant publication
publication : lien sans écrasement, ou remplacement autorisé avec
conservation du fichier précédent jusqu'à vérification ─► COMPLETED
```

| Niveau | Éléments                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------ |
| N1     | Texte exact, ordre, paragraphes vides, titres, marques, alignements, listes, notes, commentaires |
| N2     | Adaptations déclarées : SVG avec repli, surlignage arrondi, citation en retrait, fusions         |
| N3     | Non exporté et déclaré : sommaire, zones de texte, équations, formes, formats non convertibles   |
| N4     | Refusé : caractère XML interdit (bloquant), SVG actif, liens dangereux, objets OLE               |

## Commandes

Depuis la racine du dépôt :

```bash
pnpm run check                                                # tests compris
pnpm --filter @roman-studio/poc-01b-docx-export dev           # démonstration
pnpm --filter @roman-studio/poc-01b-docx-export bench:small   # mesures rapides
pnpm --filter @roman-studio/poc-01b-docx-export bench         # PERF-001..006 + TEST-261
pnpm --filter @roman-studio/poc-01b-docx-export word:outputs  # 20 documents pour Word
powershell.exe -ExecutionPolicy Bypass -File prototypes/poc-01b-docx-export/scripts/word-check.ps1
```

`POC01B_REPETITIONS=3 pnpm exec vitest run prototypes/poc-01b-docx-export`
réduit les campagnes répétées (10 par défaut, conforme au protocole).

## Structure

```text
src/source.ts       instantané RS-DOC figé (RSD-001..020), lecture SQLite d'une révision
src/analyze.ts      rapport de compatibilité, ressources contrôlées, jeton de confirmation
src/engine.ts       adaptateur du moteur docx (aucun accès disque)
src/validate.ts     validateur indépendant (lecteur POC-01A, aucun code du moteur)
src/paths.ts        politique de destination (noms Windows, liens, réseau, flux NTFS)
src/lifecycle.ts    machine à états, journal atomique, points d'interruption
src/worker.ts       génération et validation hors fil principal, garde réseau
src/service.ts      préparation, confirmation, publication contrôlée, annulation
src/recovery.ts     reprise idempotente des exportations interrompues
src/evidence.ts     preuves transmissibles (comptages et codes uniquement)
fixtures/generators/native.ts   documents natifs NAT-001..010 et oracle indépendant
scripts/            mesures, génération des 20 documents Word, contrôle PowerShell
```
