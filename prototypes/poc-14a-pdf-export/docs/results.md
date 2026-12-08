# POC-14A — Résultats expérimentaux

- Projet : Roman Studio.
- Prototype : POC-14A — exportation PDF A5 simple.
- Version documentaire : 0.9 (campagne de développement).
- Date : 08/12/2026.
- Statut : **campagne Linux complète ; campagne Windows à exécuter ; réception non prononcée.**

## 1. Synthèse

| Élément                                   | Résultat (Linux, 2 cœurs)                         |
| ----------------------------------------- | ------------------------------------------------- |
| Essais automatisés                        | 297 / 297 réussis (répétitions protocole : 10)    |
| Variantes du protocole couvertes          | 338 / 338 (docs/traceability.md)                  |
| Critères rédigés / couverts par un essai  | 153 / 153                                         |
| Manuscrits NAT-001 à NAT-010              | 10 / 10 PDF validés sans écart                    |
| Mutations du validateur (PDF, SEC, MET…)  | toutes refusées avec le code attendu              |
| Performances (indicatives, non probantes) | 1 k / 10 k / 25 k mots : max 1,44 / 3,54 / 6,35 s |
| NAT-010 (250 000 mots, 1 003 pages)       | 52,8 s dont validation 39,4 s (1 worker)          |
| Annulation (rendu, validation)            | 0,03 s / 0,01 s                                   |
| Analyse statique (format, lint, typage)   | conforme, dépôt entier                            |

Les mesures probantes de performance et le contrôle par lecteur externe
(EXP-PDF-127) doivent être réalisés sur le poste de référence Windows.

## 2. Résultats par famille (Linux, 08/12/2026)

| Fichier d’essai      |  Essais |   Durée | Résultat     |
| -------------------- | ------: | ------: | ------------ |
| native               |       9 |  22,3 s | conforme     |
| text                 |      24 |   7,6 s | conforme     |
| unicode              |      20 |   5,5 s | conforme     |
| style                |      16 |   5,3 s | conforme     |
| pagination           |      20 |  13,1 s | conforme     |
| fonts                |      10 |   2,2 s | conforme     |
| tables               |      16 |   5,9 s | conforme     |
| lists                |       4 |   2,2 s | conforme     |
| images               |      14 |   4,9 s | conforme     |
| metadata             |      10 |   3,3 s | conforme     |
| compat               |      16 |   4,9 s | conforme     |
| sources              |      16 |   1,4 s | conforme     |
| pdfMutations         |      21 |  12,2 s | conforme     |
| paths                |      17 |   3,5 s | conforme     |
| security             |      16 |   5,0 s | conforme     |
| confidentiality      |       9 |   2,0 s | conforme     |
| limits               |       9 |  12,6 s | conforme     |
| service              |       4 |   2,5 s | conforme     |
| transactions (× 10)  |      12 |  66,8 s | conforme     |
| errors (× 10)        |      12 |  37,7 s | conforme     |
| concurrency (× 10)   |      10 |  85,9 s | conforme     |
| interruptions (× 10) |      12 | 174,4 s | conforme     |
| **Total**            | **297** |         | **conforme** |

Sous Linux en tant que superutilisateur, les refus de permission réels
(PATH-015, PATH-016) ne peuvent pas être provoqués : ils sont essayés par
injection (système de fichiers défaillant) et le seront réellement sous
Windows (fichier en lecture seule).

## 3. Anomalies relevées et corrigées pendant la campagne

Chaque correction a été suivie de la réexécution des familles concernées.

| Réf.   | Constat                                                                                           | Correction                                                            |
| ------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ANO-01 | Espace insécable étirée par la justification vue comme un écart (faux refus, NAT-004)             | Règle T3 étendue ; témoin des cellules de tableau conservé            |
| ANO-02 | Retours explicites consécutifs invisibles dans le flux de glyphes (faux refus, TXT-006)           | Lignes vides déduites de l’interligne (jetons dédiés)                 |
| ANO-03 | Contenu dupliqué décalé de moins de 0,6 em non détecté (faux négatif)                             | Détection de glyphes superposés, crénage toléré                       |
| ANO-04 | Ligne de tableau plus haute qu’une page : cellules entrelacées (point ouvert TBL-014)             | Tableau linéarisé, limitation TABLE_LINEARIZED (N3) déclarée          |
| ANO-05 | Arbre de pages au compte faux accepté (pdf.js le répare en silence ; PDF-009)                     | Compte déclaré comparé aux pages réelles (pdf-lib)                    |
| ANO-06 | Flux compressé corrompu non qualifié (PDF-008)                                                    | Décompression de chaque flux contrôlée                                |
| ANO-07 | Écarts textuels tous qualifiés « texte manquant »                                                 | Classement duplication, ordre, absence, correspondance Unicode        |
| ANO-08 | Table de références décalée qualifiée « invalide » au lieu de « réparation nécessaire » (PDF-020) | Distinction table ou objet présents ailleurs                          |
| ANO-09 | Pièce jointe déclarée dans un dictionnaire direct imbriqué non détectée (SEC-024)                 | Parcours récursif des dictionnaires directs                           |
| ANO-10 | Tâche de rendu illisible : processus Electron en erreur non maîtrisée (SEC-020)                   | Tâche validée (champs, extensions, dossier) ; refus explicite, code 3 |
| ANO-11 | Image décodée avant le contrôle de sa taille en pixels (LIM-019 à 021)                            | Dimensions lues dans l’en-tête et bornées avant tout décodage         |
| ANO-12 | Police principale ou variante absente non gérée (FNT-001, FNT-007)                                | Police principale obligatoire ; variante absente déclarée et tolérée  |
| ANO-13 | Garde des fichiers sensibles sans règle PDF (CONF-013)                                            | `check:sensitive` refuse tout PDF suivi par Git                       |

| ANO-14 | Windows : émojis composés rendus par la police de secours du système sans table ToUnicode (glyphe U+0000) ; UNI-018 et NAT-004 refusés à tort | Règle T8 : admis seulement pour des caractères déclarés dans le rapport ; message GLYPH_FALLBACK précisé (texte non copiable) ; essai de reproduction unmapped.test.ts |

| ANO-15 | Windows (2ᵉ passage) : T8 trop étroite ; la famille est dessinée en plusieurs glyphes séparés par de petits écarts, le drapeau en 🏳 identifié suivi de 🌈 non identifié | T8 par grappe : écarts admis entre glyphes de secours, glyphes identifiés admis s’ils sont déclarés et dans l’ordre attendu ; cas exacts ajoutés aux essais ; diagnostic des écarts enrichi (points de code) |

ANO-14 et ANO-15 restent à confirmer par la campagne Windows.

## 4. Limitations et écarts déclarés

- Écarts approuvés le 08/12/2026 : pas de Sharp (PNG et JPEG seulement ;
  GIF, BMP, SVG, WebP déclarés non exportés) ; qpdf remplacé par les
  contrôles pdf.js et pdf-lib ; pas de Playwright ; police de secours
  déclarée pour les glyphes absents de Noto Serif.
- Notes non exportées (N3), commentaires exclus (N1), liens en texte
  simple (N2), en-têtes et pieds produits par le profil.
- Tableau imbriqué aplati (N3) ; tableau dont une ligne dépasse une page
  linéarisé (N3) ; plus de six colonnes resserrées (N2).
- Volumes MAX-001, 005, 006, 008, 009 et pages MAX-010 : comparaison
  éprouvée par une limite égale à la taille produite ; valeurs de
  production vérifiées (pas de document réel de 128 Mio ou 10 000 pages).
- Émojis composés sous Windows : rendus, mais leur texte n’est pas
  copiable depuis le PDF (police de secours sans ToUnicode), déclaré
  par GLYPH_FALLBACK.
- Comparaison bidirectionnelle par segment visuel (UAX 9 simplifié) :
  suffisante pour le texte mixte du corpus, non prouvée pour des
  imbrications bidirectionnelles complexes.

## 5. Reste à exécuter (poste de référence Windows)

1. `pnpm run check` (tous les essais, 10 répétitions).
2. `pnpm --filter @roman-studio/poc-14a-pdf-export bench` — PERF-001 à
   PERF-006, NAT-009, NAT-010, annulation.
3. `pdf:outputs` puis `reader-check.ps1` — EXP-PDF-127.
4. Contrôle visuel facultatif de trois PDF.

## 6. Décisions à proposer à la réception

À formuler après la campagne Windows, pour décision explicite de
l’auteur, puis report dans la matrice de pilotage :

- adoption de la chaîne HTML/CSS → Chromium isolé (Electron) → pdf-lib ;
- adoption du validateur indépendant (pdf.js, pdf-lib) et des règles
  T1 à T7, G1 comme oracle de référence des exportations PDF ;
- réception de POC-14A avec les limitations du § 4.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
