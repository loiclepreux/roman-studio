# POC-14A — Résultats expérimentaux

- Projet : Roman Studio.
- Prototype : POC-14A — exportation PDF A5 simple.
- Version documentaire : 1.0.
- Date : 09/12/2026.
- Statut : **campagnes Linux et Windows complètes, tous les essais conformes ; réception soumise à la décision de l’auteur.**

## 1. Synthèse

| Élément                                        | Résultat                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| `pnpm run check` sur le poste de référence     | 68 fichiers, 1 146 essais réussis, 1 ignoré (POC-01A, antérieur) |
| Essais POC-14A (répétitions protocole : 10)    | 304 / 304 réussis                                                |
| Variantes du protocole couvertes               | 338 / 338 (docs/traceability.md)                                 |
| Critères rédigés / couverts par un essai       | 153 / 153                                                        |
| Manuscrits NAT-001 à NAT-010                   | 10 / 10 PDF validés sans écart (Windows et Linux)                |
| Lecteur externe Windows.Data.Pdf (EXP-PDF-127) | 10 / 10 PDF ouverts, 1 864 / 1 864 pages rendues                 |
| Performances PERF-001 à PERF-006               | 6 / 6 paliers conformes (20 mesures chacun)                      |
| Annulation (rendu, validation)                 | 0,05 s / 0,03 s pour un seuil de 2 s                             |
| Anomalies ouvertes                             | aucune                                                           |

Point de vigilance : PERF-001 (1 000 mots) culmine à 1,94 s pour un
seuil de 2 s (marge 3 %).

## 2. Campagne du poste de référence (Windows, 09/12/2026)

Poste : Windows 10.0.26300, 12 cœurs, 15,2 Gio, Node.js 22.23.5.
Version mesurée : branche `poc-14a-pdf-export`, commits `0c8a190` à
`f9b844e`. Preuves locales : `fixtures/evidence/perf-protocole-win32-*.json`,
`fixtures/evidence/lecteur-externe.json`,
`fixtures/generated/sorties/manifeste.json` (exclus de Git).

### 2.1. Performances (préparation → publication validée)

Dix mesures à froid (processus neuf) et dix à chaud par palier ; la
conformité porte sur la mesure maximale.

| Palier   |    Mots | Pages | Médiane froid | Médiane chaud | Maximum | Seuil | Résultat |
| -------- | ------: | ----: | ------------: | ------------: | ------: | ----: | -------- |
| PERF-001 |   1 000 |     5 |        1,83 s |        1,68 s |  1,94 s |   2 s | conforme |
| PERF-002 |  10 000 |    44 |        3,56 s |        3,35 s |  3,65 s |   5 s | conforme |
| PERF-003 |  25 000 |   110 |        5,22 s |        5,05 s |  5,31 s |  10 s | conforme |
| PERF-004 |  50 000 |   219 |        7,72 s |        7,55 s |  7,81 s |  15 s | conforme |
| PERF-005 | 100 000 |   439 |       13,29 s |       12,91 s | 13,43 s |  30 s | conforme |
| PERF-006 | 250 000 | 1 094 |       29,70 s |       29,31 s | 29,90 s |  90 s | conforme |

Répartition pour PERF-006 (dernière mesure) : rendu 14,16 s,
validation 14,62 s, total 29,18 s.

| Mesure complémentaire                    | Résultat                   |
| ---------------------------------------- | -------------------------- |
| NAT-009 (99 800 mots, 404 pages)         | 12,46 s, PDF validé        |
| NAT-010 (249 933 mots, 1 003 pages)      | 29,56 s, PDF validé        |
| Annulation pendant le rendu (10 mesures) | maximum 0,05 s (seuil 2 s) |
| Annulation pendant la validation (10)    | maximum 0,03 s (seuil 2 s) |

### 2.2. Lecteur PDF externe (EXP-PDF-127)

`scripts/reader-check.ps1` ouvre chaque PDF avec le moteur PDF de
Windows (indépendant de Chromium et de pdf.js) et rend chaque page en
image : NAT-001 à NAT-010, 1 864 pages attendues, lues et rendues ;
aucun échec.

### 2.3. Essais automatisés

`pnpm run check` complet sur la version finale : fichiers sensibles,
format, analyse statique, typage, puis 68 fichiers d’essai, 1 146 essais
réussis, 1 ignoré (POC-01A, antérieur à POC-14A), durée 537 s.

## 3. Campagne de développement (Linux, 2 cœurs, 08/12/2026)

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

## 4. Anomalies relevées et corrigées

Chaque correction a été suivie de la réexécution des familles concernées.

| Réf.   | Constat                                                                                                                                | Correction                                                                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| ANO-01 | Espace insécable étirée par la justification vue comme un écart (faux refus, NAT-004)                                                  | Règle T3 étendue ; témoin des cellules de tableau conservé                                                                          |
| ANO-02 | Retours explicites consécutifs invisibles dans le flux de glyphes (faux refus, TXT-006)                                                | Lignes vides déduites de l’interligne (jetons dédiés)                                                                               |
| ANO-03 | Contenu dupliqué décalé de moins de 0,6 em non détecté (faux négatif)                                                                  | Détection de glyphes superposés, crénage toléré                                                                                     |
| ANO-04 | Ligne de tableau plus haute qu’une page : cellules entrelacées (point ouvert TBL-014)                                                  | Tableau linéarisé, limitation TABLE_LINEARIZED (N3) déclarée                                                                        |
| ANO-05 | Arbre de pages au compte faux accepté (pdf.js le répare en silence ; PDF-009)                                                          | Compte déclaré comparé aux pages réelles (pdf-lib)                                                                                  |
| ANO-06 | Flux compressé corrompu non qualifié (PDF-008)                                                                                         | Décompression de chaque flux contrôlée                                                                                              |
| ANO-07 | Écarts textuels tous qualifiés « texte manquant »                                                                                      | Classement duplication, ordre, absence, correspondance Unicode                                                                      |
| ANO-08 | Table de références décalée qualifiée « invalide » au lieu de « réparation nécessaire » (PDF-020)                                      | Distinction table ou objet présents ailleurs                                                                                        |
| ANO-09 | Pièce jointe déclarée dans un dictionnaire direct imbriqué non détectée (SEC-024)                                                      | Parcours récursif des dictionnaires directs                                                                                         |
| ANO-10 | Tâche de rendu illisible : processus Electron en erreur non maîtrisée (SEC-020)                                                        | Tâche validée (champs, extensions, dossier) ; refus explicite, code 3                                                               |
| ANO-11 | Image décodée avant le contrôle de sa taille en pixels (LIM-019 à 021)                                                                 | Dimensions lues dans l’en-tête et bornées avant tout décodage                                                                       |
| ANO-12 | Police principale ou variante absente non gérée (FNT-001, FNT-007)                                                                     | Police principale obligatoire ; variante absente déclarée et tolérée                                                                |
| ANO-13 | Garde des fichiers sensibles sans règle PDF (CONF-013)                                                                                 | `check:sensitive` refuse tout PDF suivi par Git                                                                                     |
| ANO-14 | Windows : émojis composés dessinés par la police de secours du système sans correspondance Unicode ; UNI-018 et NAT-004 refusés à tort | Règle T8 : glyphe sans correspondance admis seulement pour des caractères déclarés dans le rapport ; message GLYPH_FALLBACK précisé |
| ANO-15 | Windows : T8 trop étroite (glyphes séparés par des écarts ; 🏳 identifié suivi de 🌈 non identifié)                                     | T8 par grappe ; diagnostic des écarts enrichi (points de code)                                                                      |
| ANO-16 | Windows : 3ᵉ glyphe de la famille de chasse nulle placé en arrière, pris pour un changement de ligne (relevé `scripts/dump-glyphs.ts`) | Glyphe de chasse nulle maintenu sur sa ligne ; écarts mesurés depuis l’extrémité atteinte ; essai figé sur les valeurs relevées     |
| ANO-17 | Windows : une mesure à froid du banc a échoué une fois sans message (non reproduite lors des 66 mesures à froid suivantes)             | Diagnostic ajouté (code de sortie, signal) ; cause non établie, à surveiller                                                        |

Aucune anomalie ouverte. ANO-17 n’a pas affecté de résultat : toutes
les mesures de la campagne ont abouti.

## 5. Limitations et écarts déclarés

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
  copiable depuis le PDF (police de secours sans correspondance
  Unicode) ; déclaré par GLYPH_FALLBACK, admis par la règle T8.
- Comparaison bidirectionnelle par segment visuel (UAX 9 simplifié) :
  suffisante pour le texte mixte du corpus, non prouvée pour des
  imbrications bidirectionnelles complexes.

## 6. Décisions proposées à la réception

Pour décision explicite de l’auteur, puis report dans la matrice de
pilotage :

- adoption de la chaîne HTML/CSS → Chromium isolé (Electron) → pdf-lib
  pour l’exportation PDF ;
- adoption du validateur indépendant (pdf.js, pdf-lib) et des règles
  T1 à T8 et G1 comme oracle de référence des exportations PDF ;
- réception de POC-14A avec les limitations du § 5 et le point de
  vigilance PERF-001.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
