# POC-01B — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                           |
| -------------------- | ------------------------------------------------ |
| Projet               | Roman Studio                                     |
| Prototype            | POC-01B                                          |
| Intitulé             | Exportation DOCX                                 |
| Version cible        | V0.1                                             |
| Lot                  | L02                                              |
| Version du rapport   | 1.0                                              |
| Version du protocole | 1.0                                              |
| Statut               | Essais Windows conformes ; réception à prononcer |
| Date                 | 2026-12-08                                       |
| Branche              | `poc-01b-docx-export`                            |

Les essais ont été lancés sur instruction de l'auteur du 2026-12-08
(« continuons la suite du projet »), valant autorisation expérimentale
(§ 20.2). Résultats préliminaires obtenus sous Linux (2 cœurs, 8 Gio,
Node 22.23.5) ; la réception exige l'exécution sur le PC Windows de
référence, l'ouverture des 20 documents dans Microsoft Word et
l'approbation de l'auteur.

## 2. Arbitrages proposés (à valider : ARB-09 à ARB-12)

| ID     | Question                              | Proposition et justification                                                                                                                                                                                                                                                                                                                                                                                 |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ARB-09 | Moteur de génération (TECH-004, § 15) | **Bibliothèque `docx` 9.16.2 derrière un adaptateur** (`src/engine.ts`), validation par un code distinct (lecteur POC-01A). Sections, fusions verticales, tableaux imbriqués, notes, commentaires, signets, liens et images couverts ; les défauts relevés en essai préalable (caractères interdits supprimés en silence, tabulations littérales) sont neutralisés. Génération OOXML directe non nécessaire. |
| ARB-10 | Illustrations                         | PNG, JPEG, GIF et BMP intégrés tels quels, **métadonnées privées retirées** (EXIF, XMP, textes PNG, commentaires JPEG ; pixels inchangés). SVG intégré avec repli PNG neutre (N2). WebP, TIFF, EMF et WMF **non exportés et déclarés** (N3) faute de convertisseur local qualifié ; Sharp à évaluer en L03 si l'auteur le souhaite.                                                                          |
| ARB-11 | Persistance de l'annexe D14           | Le prototype lit l'annexe dans la trace d'importation S6 (`imports`) et accepte une future table `annexes` (révision → annexe). Proposition : migration **S7 `annexes`** en L03, avec le RS-DOC v2 de `packages/shared` (D14), pour que les annexes suivent les révisions éditées et pas seulement importées.                                                                                                |
| ARB-12 | Reproductibilité                      | **Logique, pas binaire.** Deux variations volatiles identifiées : dates `dcterms:created/modified` et identifiants de relation des liens externes tirés au hasard par `docx`. Proposition : accepter la reproductibilité logique en L02 ; post-traitement déterministe en L03 seulement si une empreinte binaire stable devient une exigence.                                                                |

## 3. Réalisation

| Élément      | Réalisation                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source       | Instantané figé d'une révision déterminée (JSON ou SQLite POC-03A), empreintes de blocs et manifeste revérifiées, références d'annexe contrôlées     |
| Destination  | Dossier autorisé, nom Windows sûr (réservés, caractères, point ou espace final, flux NTFS), liens et jonctions refusés, réseau refusé                |
| Analyse      | Inventaire N1–N4, limitations localisées, ressources contrôlées (présence, intégrité réelle, empreinte, format, extension, MIME, dimensions, pixels) |
| Rapport      | JSON versionné (Zod), sans chemin ni texte ; jeton lié à l'exportation, la source, le profil, les limitations et la destination                      |
| Confirmation | Jeton exigé, révision et ressources revérifiées (nouvelle analyse : jeton identique), remplacement seulement sur autorisation explicite              |
| Génération   | Worker unique par exportation (génération puis validation), garde réseau, progression, annulation hors phase critique                                |
| Validation   | Lecteur POC-01A + contrôles propres : CRC, tailles, OOXML, contenu actif, métadonnées en liste blanche, confidentialité, contenu complet             |
| Publication  | `.partial` dans le dossier de destination ; lien sans écrasement ; remplacement avec fichier précédent conservé jusqu'à vérification ; verrou Word   |
| Reprise      | Journal par étape ; récupération idempotente ; une opération d'un processus vivant n'est jamais interrompue                                          |
| Preuves      | Comptages, codes et durées seulement (`src/evidence.ts`) ; fichiers d'essai et corpus exclus de Git                                                  |

## 4. Campagnes (Linux, 10 répétitions pour TRX, INT, ERR, CONC)

| Famille                | Objet                                                    | Résultat                                       |
| ---------------------- | -------------------------------------------------------- | ---------------------------------------------- |
| NAT-001 à 010          | Documents natifs, oracle indépendant du moteur           | **10/10** identiques à l'oracle et validés     |
| REX (CORPUS-001 à 010) | Import POC-01A → export → réimport                       | **10/10** flux identiques                      |
| TXT-001 à 024          | Texte obligatoire                                        | **24/24**, distance d'édition nulle            |
| CMP-001 à 016          | Classification préalable                                 | **16/16**                                      |
| PROF-001 à 010         | Profils documentaires                                    | **10/10**                                      |
| RSD-001 à 020          | Sources invalides                                        | **20/20** rejetées avant analyse               |
| RES-001 à 015          | Ressources                                               | **15/15** déclarées, originaux intacts         |
| PATH-001 à 020         | Destinations interdites                                  | **20/20** sans aucune écriture                 |
| SEC-001 à 025          | Sécurité (sortie altérée et source hostile)              | **25/25**                                      |
| CONF-001 à 015         | Confidentialité                                          | **15/15**                                      |
| LIM-001 à 030          | Limites (bornes inférieure, égale, supérieure)           | **30/30**                                      |
| VAL-001 à 012          | Divergences volontaires                                  | **12/12** détectées                            |
| ZIP-001 à 020          | Archives invalides                                       | **20/20** rejetées                             |
| TRX-001 à 012          | Transactions                                             | **120/120**                                    |
| INT-001 à 012          | Interruptions (arrêt réel du processus)                  | **120/120**, moitié avec fichier préexistant   |
| ERR-001 à 012          | Erreurs système injectées                                | **120/120**                                    |
| CONC-001 à 010         | Concurrence                                              | **100/100**                                    |
| TEST-263               | Reproductibilité : 5 graines × 3 générations × 3 exports | **45/45** logiquement identiques (§ 2, ARB-12) |
| Word (20 documents)    | Ouverture sans réparation, texte après réenregistrement  | **À exécuter sur le PC de référence**          |

Qualité : TypeScript strict, ESLint (0 avertissement), Prettier.
251 tests conformes sous Linux. PC Windows de référence (2026-12-08) :
`pnpm run check` 838/840 ; après correction de A01B-12, CONC rejoué 10/10 ;
contrôle Word 20/20 et texte intact après réenregistrement (2/2).

Notes de méthode :

- LIM : comptages (999/1000/1001 ressources, 99 999/100 000/100 001
  blocs), profondeur (127/128/129) et pixels (49 999 999/50 000 000/
  50 000 001) essayés à leur valeur réelle ; limites de volume
  (128 Mio, 512 Mio, 64 Mio, 256 Mio, 1 Gio) essayées avec le même code
  de comparaison sur une limite fixée à la taille exacte de l'objet, et
  valeurs de production vérifiées.
- PATH-017/018 : lien symbolique sous Linux, jonction sous Windows
  (l'essai est ignoré si le poste interdit d'en créer).

## 5. Mesures (PERF-001 à 006, 10 à froid + 10 à chaud, préparation → publication validée)

Linux (2 cœurs, 7,8 Gio, Node 22.23.5), 2026-12-08 — **préliminaire** :

| Variante | Mots    | Médiane à froid | Médiane à chaud | Maximum | Seuil | Résultat |
| -------- | ------- | --------------- | --------------- | ------- | ----- | -------- |
| PERF-001 | 1 000   | 0,56 s          | 0,65 s          | 0,90 s  | 2 s   | Conforme |
| PERF-002 | 10 000  | 0,68 s          | 0,54 s          | 0,93 s  | 5 s   | Conforme |
| PERF-003 | 25 000  | 0,86 s          | 0,68 s          | 0,93 s  | 10 s  | Conforme |
| PERF-004 | 50 000  | 1,00 s          | 0,91 s          | 1,15 s  | 15 s  | Conforme |
| PERF-005 | 100 000 | 1,57 s          | 1,43 s          | 1,80 s  | 30 s  | Conforme |
| PERF-006 | 250 000 | 3,56 s          | 3,28 s          | 4,03 s  | 90 s  | Conforme |

TEST-261 : annulation pendant la génération, 0,02 s au maximum (seuil 2 s).

PC Windows de référence (Windows 10.0.26300, 12 cœurs, 15,2 Gio, Node 22.23.5), 2026-12-08 :

| Variante | Mots    | Médiane à froid | Médiane à chaud | Maximum | Seuil | Résultat |
| -------- | ------- | --------------- | --------------- | ------- | ----- | -------- |
| PERF-001 | 1 000   | 0,36 s          | 0,32 s          | 0,37 s  | 2 s   | Conforme |
| PERF-002 | 10 000  | 0,41 s          | 0,36 s          | 0,42 s  | 5 s   | Conforme |
| PERF-003 | 25 000  | 0,49 s          | 0,42 s          | 0,49 s  | 10 s  | Conforme |
| PERF-004 | 50 000  | 0,62 s          | 0,53 s          | 0,66 s  | 15 s  | Conforme |
| PERF-005 | 100 000 | 0,88 s          | 0,79 s          | 0,94 s  | 30 s  | Conforme |
| PERF-006 | 250 000 | 2,04 s          | 1,95 s          | 2,06 s  | 90 s  | Conforme |

TEST-261 sous Windows : 0,01 s au maximum.

## 6. Anomalies détectées et corrigées pendant les essais

| ID      | Gravité | Constat                                                                                                                               | Correction                                                            |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| A01B-01 | G1      | Surlignage de couleur non standard exporté en trame : la marque disparaissait à la relecture (CMP-003)                                | Couleur de surlignage Word la plus proche ; adaptation déclarée (N2)  |
| A01B-02 | G1      | Échec de la seule écriture finale du journal : fichier publié mais exportation notée FAILED (TRX-011)                                 | Publication vérifiée jamais défaite ; état RECOVERY puis COMPLETED    |
| A01B-03 | G1      | Saut de section continu ancré dans un tableau abandonné sans déclaration (reproductibilité)                                           | Limitation déclarée (N3) ; validateur aligné                          |
| A01B-04 | G2      | Paragraphe porteur ajouté par Word après un tableau précédant un saut de section, non déclaré                                         | Adaptation déclarée (SECTION_AFTER_TABLE, N2) ; oracle et validateur  |
| A01B-05 | G2      | Lecture depuis SQLite : la connexion elle-même contrôlée comme identifiant, toute sélection refusée (CONC-003)                        | Contrôle limité aux trois identifiants                                |
| A01B-06 | G2      | Une récupération lancée pendant une exportation l'aurait interrompue (CONC-008)                                                       | Processus propriétaire dans le journal ; opération vivante ignorée    |
| A01B-07 | G2      | Permission refusée présentée comme document ouvert dans Word (ERR-007)                                                                | Verrou reconnu seulement sur EBUSY, ou EPERM sous Windows             |
| A01B-08 | G2      | Métadonnées privées des images (EXIF, XMP, textes PNG) intégrées telles quelles (CONF-011)                                            | Retrait sans toucher aux pixels ; adaptation déclarée (N1)            |
| A01B-09 | G3      | Styles de titres en gras : marque ajoutée à la relecture                                                                              | Gras retiré des styles (la mise en forme reste celle de la source)    |
| A01B-10 | G3      | Formats non convertibles classés « image corrompue » ; intégrité des images non contrôlée                                             | Contrôle de conversion avant les dimensions ; CRC PNG, marqueurs JPEG |
| A01B-12 | G3      | Essais CONC-003/004 : base d'essai laissée ouverte, suppression refusée par Windows (EBUSY) ; script Word mal converti par PowerShell | Base fermée ; ouverture Word en forme courte (essais seulement)       |
| A01B-11 | G3      | Deux workers par exportation : 0,85 s pour 1 000 mots                                                                                 | Session unique (génération puis validation) : 0,4 s                   |

## 7. Limites et points ouverts

1. **PC Windows de référence** : essais, mesures et contrôle Word
   conformes le 2026-12-08.
2. **Largeur des colonnes** : l'annexe D14 ne conserve que le nombre de
   colonnes ; les colonnes sont réparties également (mise en page, pas
   de contenu).
3. **Listes** : numérotation décimale ou puces ; les formats romains ou
   alphabétiques ne sont déjà plus portés par RS-DOC v1 (POC-01A).
4. **Polices** : disponibilité jugée sur une liste de polices standard,
   pas sur les polices installées du poste.
5. **SVG** : le repli est un PNG transparent ; une version ancienne de
   Word afficherait un cadre vide (Word 2016 et suivants lisent le SVG).
6. **Reproductibilité binaire** non atteinte (ARB-12).
7. **Electron et interface** : hors périmètre de ce prototype.

## 8. Décision proposée

Faisabilité de l'exportation démontrée sous Linux et sur le PC Windows
de référence (Word 20/20) : texte, structure,
annotations et illustrations retrouvés à l'identique par un validateur
indépendant ; aucune publication invalide, aucun écrasement non
autorisé, aucune perte de fichier préexistant sur 460 exécutions
transactionnelles. Réception subordonnée à l'approbation de l'auteur et aux arbitrages
ARB-09 à ARB-12.
