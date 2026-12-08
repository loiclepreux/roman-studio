# POC-14A — Procédures expérimentales

- Projet : Roman Studio.
- Prototype : POC-14A.
- Objet : exportation PDF simple.
- Version cible : V0.1.
- Version documentaire : 1.0.
- Date de création : 06/12/2026 ; complété le 08/12/2026.
- Statut : complété — en attente de réception.
- Autorisation expérimentale : oui (08/12/2026).

## 1. Principes

- Tous les essais sont automatisés (Vitest), sauf le contrôle visuel
  facultatif du § 5.
- Chaque essai construit ses propres documents fictifs (générateur
  `fixtures/generators/pdf.ts`) dans un dossier temporaire supprimé à la fin.
- Une exportation est déclarée conforme uniquement si le validateur
  indépendant ne relève **aucun** écart (`findings` vide).
- Les essais négatifs exigent le refus **et** le code attendu.
- Les campagnes transactionnelles sont répétées `POC14A_REPETITIONS`
  fois (10 par défaut).

## 2. Inventaire des fichiers d’essai

| Fichier                    | Essais | Objet                                                           |
| -------------------------- | -----: | --------------------------------------------------------------- |
| `native.test.ts`           |      9 | NAT-001 à NAT-008 validés ; mots effectifs à ± 1 % des cibles   |
| `text.test.ts`             |     24 | TXT-001 à TXT-024                                               |
| `unicode.test.ts`          |     20 | UNI-001 à UNI-020                                               |
| `style.test.ts`            |     16 | STY-001 à STY-016 (marques, alignements, retraits, espacements) |
| `pagination.test.ts`       |     20 | PAG-001 à PAG-024 (dont mutations PAG-022, PAG-023)             |
| `fonts.test.ts`            |     10 | FNT-001 à FNT-015                                               |
| `tables.test.ts`           |     16 | TBL-001 à TBL-016 (TBL-014 : tableau linéarisé)                 |
| `lists.test.ts`            |      4 | CRIT-037 à CRIT-039 (listes à puces et numérotées)              |
| `images.test.ts`           |     14 | IMG-001 à IMG-015                                               |
| `metadata.test.ts`         |     10 | MET-001 à MET-010                                               |
| `compat.test.ts`           |     16 | CMP-001 à CMP-016                                               |
| `sources.test.ts`          |     16 | RSD-001 à RSD-020                                               |
| `pdfMutations.test.ts`     |     21 | PDF-001 à PDF-020 + témoin                                      |
| `paths.test.ts`            |     17 | PATH-001 à PATH-020                                             |
| `security.test.ts`         |     16 | SEC-001 à SEC-025                                               |
| `confidentiality.test.ts`  |      9 | CONF-001 à CONF-015                                             |
| `limits.test.ts`           |      9 | LIM-001 à LIM-030                                               |
| `transactions.test.ts`     |     12 | TRX-001 à TRX-012 × 10                                          |
| `interruptions.test.ts`    |     12 | INT-001 à INT-012 × 10 (processus enfant arrêté, code 137)      |
| `errors.test.ts`           |     12 | ERR-001 à ERR-012 × 10                                          |
| `concurrency.test.ts`      |     10 | CONC-001 à CONC-010 × 10                                        |
| `service.test.ts`          |      4 | Parcours de service de bout en bout                             |
| `scripts/benchmark.ts`     |      — | PERF-001 à PERF-006, NAT-009, NAT-010, annulation               |
| `scripts/reader-check.ps1` |      — | EXP-PDF-127 : ouverture et rendu par Windows.Data.Pdf           |

## 3. Mutations du validateur

Chaque mutation part d’un PDF produit **et validé**, applique une
altération ciblée puis exige le refus :

- octets bruts : troncature, signature, fichier vide ou non PDF, table de
  références invalide ou décalée, objet invalide, flux compressé corrompu ;
- objets (pdf-lib) : arbre de pages incohérent, PDF sans page,
  dimensions, rotation, contenu vidé, page dupliquée ou permutée,
  ToUnicode altérée, police non incorporée, découpe, décalage hors zone,
  page blanche, contenu superposé, texte blanc, police non déclarée,
  métadonnées interdites, XMP, JavaScript, action automatique, pièce
  jointe, identifiant ou chemin interne.

## 4. Commandes

Depuis la racine du dépôt :

```bash
pnpm run check
pnpm exec vitest run prototypes/poc-14a-pdf-export
pnpm --filter @roman-studio/poc-14a-pdf-export bench
pnpm --filter @roman-studio/poc-14a-pdf-export pdf:outputs
powershell.exe -ExecutionPolicy Bypass -File prototypes/poc-14a-pdf-export/scripts/reader-check.ps1
```

## 5. Contrôle visuel facultatif

Ouvrir NAT-004, NAT-005 et NAT-006 de `fixtures/generated/sorties/`
dans le lecteur PDF habituel et vérifier : format A5, marges, numéros de
page, styles, illustrations, tableaux, caractères spéciaux.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
