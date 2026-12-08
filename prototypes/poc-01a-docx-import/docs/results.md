# POC-01A — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                 |
| -------------------- | -------------------------------------- |
| Projet               | Roman Studio                           |
| Prototype            | POC-01A                                |
| Intitulé             | Importation DOCX                       |
| Version cible        | V0.1                                   |
| Lot                  | L02                                    |
| Version du rapport   | 1.0                                    |
| Version du protocole | 1.0                                    |
| Statut               | Réceptionné par l'auteur le 2026-12-08 |
| Date                 | 2026-12-08                             |
| Branche              | `poc-01a-docx-import`                  |

Les essais ont été lancés sur instruction de l'auteur du 2026-12-08
(« faire dans l'ordre des documents »), valant autorisation
expérimentale (§ 20.2, étape 15). Résultats préliminaires obtenus sous
Linux (2 cœurs, 8 Gio, Node 22.23.5) ; la réception exige l'exécution
sur le PC Windows de référence et l'approbation de l'auteur (REC-023).

## 2. Décisions techniques (validées le 2026-12-08 : D13 à D15)

| ID     | Question                          | Proposition et justification                                                                                                                                                                                                                                                                                                      |
| ------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ARB-06 | Rôle de Mammoth (TECH-002/003)    | **Analyse OOXML directe comme convertisseur principal**, Mammoth en conversion comparative. Essai préliminaire : Mammoth accepte silencieusement les modifications suivies (insertion gardée, suppression retirée, aucun message : CRIT-126) et ignore les sauts de page sans signalement (CRIT-060). Alternative prévue au § 15. |
| ARB-07 | Éléments absents de RS-DOC v1     | Tableaux, images, notes, commentaires, liens, champs conservés dans l'**annexe** du paquet (N2), rattachés aux blocs par identifiant et position. Le texte des cellules reste dans le flux (provenance « cell »). Un RS-DOC v2 (tableaux, images, notes) est à définir dans `packages/shared` au lot L03 (prolonge ARB-04).       |
| ARB-08 | Correctif de POC-02 (réceptionné) | L'éditeur refusait deux éléments **déjà autorisés par RS-DOC v1** : exposant/indice et retrait sémantique (`indent`, `keepWithNext`). Correctif additif : extensions Tiptap officielles et attributs RS-DOC. Les 66 tests de POC-02 restent conformes.                                                                            |

## 3. Réalisation

| Élément    | Réalisation                                                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Source     | Contrôles (existence, permissions, extension, signature réelle, taille), lecture seule, SHA-256, copie indépendante vérifiée        |
| ZIP        | yauzl ; inventaire validé avant lecture : noms (traversée, absolu, Windows, UNC, réservés), casse, liens, chiffrement, tailles, CRC |
| XML        | saxes : DTD interdite, entités prédéfinies seulement, encodage strict, profondeur et nœuds bornés                                   |
| OOXML      | Types de contenus, relations (résolution stricte, sortie du paquet refusée), styles hérités, numérotation, métadonnées              |
| Révisions  | Deux représentations (finale, originale) ; politique explicite exigée à l'activation (accepter / refuser)                           |
| Conversion | RS-DOC v1 (schéma POC-03A inchangé), identifiants aléatoires, provenance par bloc, structure (chapitres, scènes, listes)            |
| Contrôles  | Extraction textuelle indépendante par partie (oracle d'exécution) ; Mammoth comparatif ; validation RS-DOC et références            |
| Rapport    | JSON versionné (Zod) : inventaire N1–N4, pertes, anomalies localisées et classées, `activationAllowed`, raisons de blocage          |
| Isolation  | Worker Threads (TECH-022) avec garde réseau ; zone de préparation par importation ; journal d'état persistant                       |
| Activation | Ressources écrites d'abord, puis transaction SQLite unique (manuscrit, révision initiale, ressources, trace S6) ; retour arrière    |
| Reprise    | Préparation interrompue nettoyée ; activation interrompue : la base fait foi (terminée ou ramenée en attente)                       |

## 4. Campagnes

| Corpus    | Objet                      | Résultat                                                                                    | Critères                      |
| --------- | -------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------- |
| 001 à 010 | Documents de référence     | **10/10** identiques à l'oracle après activation                                            | CRIT-028 à 049, REC-002 à 005 |
| 011       | Variantes textuelles       | 20/20                                                                                       | CRIT-037 à 047                |
| 012       | Héritage des styles        | 5 documents, marques identiques à l'oracle                                                  | CRIT-064 à 081                |
| 013       | Modifications suivies      | 10/10, deux représentations, politique exigée                                               | CRIT-124 à 126                |
| 014       | Éléments complexes         | 10 zones, 20 formes, 20 équations, 5 OLE, 10 contrôles, 20 champs                           | CRIT-127 à 132                |
| 015       | Relations et ressources    | 50 ressources, 20 références multiples, 20 externes                                         | CRIT-100 à 103                |
| 016       | Métadonnées                | 5/5                                                                                         | CRIT-021                      |
| 017       | Détection structurelle     | 10/10, aucune structure imposée                                                             | CRIT-050 à 063                |
| 018       | Origines documentaires     | OOXML 5/5, bibliothèque `docx` 5/5, LibreOffice 5/5 (Linux), **Word 5/5 (PC de référence)** | CRIT-049                      |
| 019       | Archives ZIP invalides     | **15/15**                                                                                   | CRIT-026                      |
| 020       | Composants XML invalides   | **20/20**                                                                                   | CRIT-027                      |
| 021       | Sécurité                   | **25/25**                                                                                   | CRIT-185 à 201                |
| 022       | Limites techniques         | **21/21**                                                                                   | CRIT-202                      |
| 023       | Transactions               | **100/100**                                                                                 | CRIT-161 à 172                |
| 024       | Interruptions (arrêt réel) | **100/100**                                                                                 | CRIT-177, 178, 183            |
| 025       | Erreurs techniques         | **100/100**                                                                                 | CRIT-173 à 184                |
| 029       | Reproductibilité           | 5 graines : binaire et logique identiques                                                   | CRIT-226                      |
| 030       | Confidentialité            | 10/10                                                                                       | CRIT-203 à 212                |
| —         | Compatibilité éditeur      | 10/10 chargés dans le schéma POC-02, aller-retour sans perte                                | CRIT-144                      |

Qualité : TypeScript, ESLint (0 avertissement), Prettier. PC Windows :
588 tests conformes sur 590 (2 ignorés : LibreOffice absent du PC,
conforme sous Linux ; origine Word exécutée ensuite : 5/5).

## 5. Mesures (CORPUS-026, 10 à froid + 10 à chaud)

PC Windows de référence (Windows 10.0.26300, 12 cœurs, 15,2 Gio, Node 22.23.5), 2026-12-08 :

| Critère  | Mots    | Médiane à froid | Médiane à chaud | Maximum | Seuil | Résultat |
| -------- | ------- | --------------- | --------------- | ------- | ----- | -------- |
| CRIT-213 | 1 000   | 0,39 s          | 0,36 s          | 0,44 s  | 2 s   | Conforme |
| CRIT-214 | 10 000  | 0,47 s          | 0,41 s          | 0,53 s  | 5 s   | Conforme |
| CRIT-215 | 25 000  | 0,50 s          | 0,47 s          | 0,51 s  | 10 s  | Conforme |
| CRIT-216 | 50 000  | 0,59 s          | 0,55 s          | 0,64 s  | 15 s  | Conforme |
| CRIT-217 | 100 000 | 0,74 s          | 0,67 s          | 0,77 s  | 30 s  | Conforme |
| CRIT-218 | 250 000 | 1,15 s          | 1,08 s          | 1,22 s  | 90 s  | Conforme |

Mesures préliminaires Linux (2 cœurs) : maximum 1,86 s pour 250 000 mots.

CRIT-219 : progression strictement croissante jusqu'à 100 % (120/120).
CRIT-220 : annulation pendant la conversion, moins de 0,01 s sous Windows (seuil 2 s).

Complémentaires : 1 000 000 de mots préparés en 6,5 s (CRIT-231) ;
500 images en 3,8 s (CRIT-232) ; mémoire maximale du processus
principal 725 Mio (le worker n'est pas inclus, CRIT-233 partiel).

## 6. Anomalies détectées et corrigées

| ID      | Gravité | Constat                                                                                                        | Correction                                                |
| ------- | ------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| A01A-01 | G1      | Une cible de relation `../../../x` était normalisée à la racine du paquet au lieu d'être refusée (SEC-025)     | Résolution stricte : toute sortie du paquet est refusée   |
| A01A-02 | G1      | Révisions présentes seulement dans une note : non comptées, donc acceptées silencieusement (REV-008, CRIT-126) | Révisions comptées dans toutes les histoires              |
| A01A-03 | G2      | Noms d'entrées dangereux refusés par yauzl mais classés « archive invalide »                                   | Noms décodés et classés par le prototype (UNSAFE_ARCHIVE) |
| A01A-04 | G2      | Éditeur POC-02 : exposant, indice et retrait sémantique RS-DOC refusés ou perdus (CRIT-144)                    | Correctif additif de POC-02 (ARB-08)                      |
| A01A-05 | G3      | Police par défaut du document comptée comme perte de mise en forme                                             | Comparaison avec la mise en forme par défaut              |

## 7. Limites et points ouverts

1. **PC Windows de référence** : campagnes et mesures à rejouer.
2. **Origine Word (CORPUS-018)** : 5/5 documents réenregistrés par
   Microsoft Word importés à l'identique (2026-12-08).
3. **CORPUS-028** : les ressources synthétiques se compressent très
   bien ; le volume de 128 Mio n'est pas atteint (mesure à refaire avec
   des images moins compressibles si l'auteur le souhaite).
4. **Electron** : la compatibilité applicative n'est pas évaluée ici.
5. **Variante OOXML Strict** : refusée explicitement (non prise en charge).
6. **better-sqlite3** (§ 14.2) remplacé par `node:sqlite`, conformément
   à la décision de POC-03A.

## 8. Décision proposée

Faisabilité de l'importation démontrée sous Linux avec l'analyse OOXML
directe. Essais exécutés et conformes sur le PC Windows de référence, origine
Word comprise. Arbitrages ARB-06 à ARB-08 validés (D13 à D15) ;
prototype réceptionné par l'auteur le 2026-12-08.
