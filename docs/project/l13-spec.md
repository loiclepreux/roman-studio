# Lot L13 — Statistiques et objectifs : description

## 1. Identification

| Propriété  | Valeur                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Lot        | L13 — Statistiques et objectifs (version cible V0.2)                                            |
| Étape      | L13.01 — Description à valider par l'auteur                                                     |
| Version    | 1.0                                                                                             |
| Date       | 2027-01-02                                                                                      |
| Références | Cahier des charges V5.0 (chap. 67 et 68), plan de pilotage V0.3, matrice V0.3 (2027-01-02, L12) |
| Données    | Fictives uniquement dans les essais et les livraisons                                           |

## 2. Objet

Donner à l'auteur, pour le roman ouvert, des chiffres exacts et
expliqués : combien de mots, où, à quel rythme, et où il en est de ses
objectifs s'il en a fixé. Rien n'est imposé : pas de rappel, pas de
notification.

## 3. Exigences couvertes

| Exigence       | Intitulé              | Critère d'acceptation (cahier)                                       |
| -------------- | --------------------- | -------------------------------------------------------------------- |
| REQ-FUN-067.01 | Widgets modulables    | Déplacer une carte ; la disposition est retrouvée                    |
| REQ-FUN-067.02 | Statistiques texte    | « Un deux trois » : trois mots selon la convention                   |
| REQ-FUN-067.04 | Rapports              | Exporter un rapport : les valeurs correspondent aux filtres affichés |
| REQ-FUN-068.01 | Objectifs facultatifs | Objectifs désactivés : aucun rappel imposé                           |
| REQ-FUN-068.02 | Période et fuseau     | Changer de fuseau autour de minuit : agrégation journalière correcte |
| REQ-FUN-068.03 | Progression           | Objectif de 1 000 mots, 250 réalisés : 25 %                          |
| REQ-FUN-068.04 | Export rapports       | Exporter en CSV : valeurs et période identiques au tableau           |

Règles du cahier : les totaux indiquent leur périmètre (CA-067) ;
mesures exactes et estimations distinguées ; une restauration ne compte
pas comme de l'écriture ; modifier un objectif ne change pas les
statistiques passées (CA-068).

REQ-FUN-067.03 (statistiques narratives et IA) relève de la V0.3.

## 4. Choix validés par l'auteur (2027-01-02)

| Id  | Choix                                                                                     |
| --- | ----------------------------------------------------------------------------------------- |
| A   | Mots comptés **comme Word** : « l'aube » compte pour un mot                               |
| B   | Rapport exporté en **CSV** (ouvrable dans Excel) ; PDF et Excel plus tard                 |
| C   | Productivité calculée aussi pour les jours encore présents dans l'historique des versions |
| D   | Journées de minuit à minuit, à l'**heure du PC** (Paris)                                  |

## 5. Conventions de calcul

| Mesure           | Règle                                                                                                                                                                                                  | Nature     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| Mot              | Suite de caractères sans espace contenant au moins une lettre ou un chiffre : « l'aube » = 1, « porte-fenêtre » = 1, « 1984 » = 1 ; « — » ou « » » seuls ne comptent pas                               | Exacte     |
| Caractères       | Caractères visibles (graphèmes), avec et sans espaces : « é » composé ou « 👩‍👧 » comptent pour un                                                                                                       | Exacte     |
| Périmètre        | Texte des scènes (paragraphes, titres, citations, listes, tableaux) ; titres de chapitres et de scènes, légendes et annotations exclus ; notes de bas de page exclues par défaut, incluses sur demande | Affiché    |
| Pages            | Mots ÷ 250 (manuscrit), étiquetées « estimation »                                                                                                                                                      | Estimation |
| Temps de lecture | Mots ÷ 200 par minute, vitesse réglable                                                                                                                                                                | Estimation |
| Progression      | Scènes au statut « Terminée » ÷ scènes ; chapitres dont toutes les scènes sont terminées ÷ chapitres ; « non applicable » s'il n'y a rien                                                              | Exacte     |
| Mots ajoutés     | Pour chaque enregistrement du texte : les mots gagnés ; les mots supprimés ne les diminuent pas                                                                                                        | Exacte     |
| Total net        | Pour chaque enregistrement : mots après − mots avant (peut être négatif)                                                                                                                               | Exacte     |
| Hors écriture    | Restauration d'une version, importation Word, copie d'un roman : ni ajouts ni net ; le total repart de la nouvelle valeur                                                                              | Règle      |
| Jour             | De minuit à minuit, heure locale du PC, à la date de l'enregistrement                                                                                                                                  | Règle      |
| Semaine, mois    | Du lundi au dimanche ; mois du calendrier                                                                                                                                                              | Règle      |

## 6. Écran « Tableau de bord »

### 6.1. Croquis

```text
┌ Navigation ┐ ┌ Tableau de bord — « Le Phare » ───────────── [Exporter en CSV…] ┐
│ Bibliothèque│ │ Période : (•) 7 jours ( ) 30 jours ( ) Tout   [ ] Inclure les notes│
│ Écriture    │ │ ┌ Totaux ────────────────────────────── [↑] [↓] [Masquer] ┐        │
│ Tableau de  │ │ │ 48 312 mots · 281 406 caractères · ≈ 193 pages (est.)   │        │
│  bord       │ │ │ Lecture ≈ 4 h 02 (est., 200 mots/min)                   │        │
│ Réglages    │ │ └─────────────────────────────────────────────────────────┘        │
│             │ │ ┌ Productivité ────────────────────── [↑] [↓] [Masquer] ┐        │
│             │ │ │ Jour        Ajoutés   Net                              │        │
│             │ │ │ 02/01/2027   1 204   +1 010  ███████████               │        │
│             │ │ │ 01/01/2027     350    −120   █                          │        │
│             │ │ └─────────────────────────────────────────────────────────┘        │
│             │ │ ┌ Objectifs (facultatifs) ─────────── [↑] [↓] [Masquer] ┐        │
│             │ │ │ Aucun objectif. [Fixer un objectif…]                   │        │
│             │ │ └─────────────────────────────────────────────────────────┘        │
│             │ │ ┌ Par chapitre ───── ┐ ┌ Progression ───────────────────┐        │
│             │ │ │ Chap. 1  12 004    │ │ Scènes terminées 12 / 40 (30 %)│        │
└─────────────┘ └──────────────────────────────────────────────────────────────────────┘
```

### 6.2. Cartes

| Carte        | Contenu                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------ |
| Totaux       | Mots, caractères avec et sans espaces, pages et temps de lecture (estimations étiquetées)        |
| Par chapitre | Mots de chaque chapitre et de chaque scène (dépliable) ; le total est égal à la carte « Totaux » |
| Productivité | Une ligne par jour de la période : mots ajoutés, total net, barre proportionnelle                |
| Objectifs    | Objectifs fixés et progression en % ; « Aucun objectif » sinon                                   |
| Progression  | Scènes et chapitres terminés                                                                     |

Chaque carte se monte, se descend ou se masque ; « Cartes masquées »
permet de les réafficher. La disposition est gardée et retrouvée à la
relance. Pas de nouvelle bibliothèque de graphiques : des tableaux
lisibles et des barres simples, accessibles au lecteur d'écran.

### 6.3. Objectifs

- Désactivés au départ ; aucun rappel, aucune notification, jamais.
- Par roman : mots par jour, par semaine ou par mois (total net de la
  période) ; facultativement, un total à atteindre à une date
  (échéance).
- Progression = réalisé ÷ objectif, en %, plafonnée à l'affichage à
  « objectif atteint » (le réalisé reste exact).
- Changer ou supprimer un objectif ne modifie aucun chiffre passé.

### 6.4. Export CSV

« Exporter en CSV… » enregistre le tableau affiché : la période, le
périmètre (notes incluses ou non), les totaux, les chapitres, les jours
et les objectifs. Fichier UTF-8, séparateur « ; », nombres à la
française, ouvrable dans Excel. Le nom et le dossier se choisissent
comme pour les exports Word et PDF ; un fichier existant n'est jamais
remplacé sans accord. Le texte du roman n'y figure jamais.

### 6.5. Accessibilité

Tout au clavier ; tableaux avec en-têtes ; contrôle axe-core et
affichage à 200 % dans les essais de bout en bout.

## 7. Stockage (pour information)

Une migration 16 ajoute les chiffres de chaque révision publiée (mots,
caractères, mots ajoutés et total net, nature), calculés dans la même
transaction que la révision. Les révisions encore présentes dans
l'historique sont calculées une fois, au premier affichage (choix C).
Les objectifs et la disposition des cartes sont rangés dans la base.
Aucune nouvelle dépendance.

## 8. Hors périmètre

- Statistiques narratives (personnages, intrigues, dialogues,
  vocabulaire) et coûts d'IA (REQ-FUN-067.03, V0.3).
- Rapports PDF et Excel (choix B).
- Cartes redimensionnables et glisser-déposer (le déplacement se fait
  par boutons, au clavier).

## 9. Découpage

| Étape  | Contenu                                                                    | Essais                                                |
| ------ | -------------------------------------------------------------------------- | ----------------------------------------------------- |
| L13.02 | Comptage (mots, caractères, périmètre) dans `packages/shared`              | Corpus fictif connu, comparaisons, cas limites        |
| L13.03 | Migration 16 : chiffres par révision, productivité, objectifs, disposition | Fuseau autour de minuit, restauration non comptée     |
| L13.04 | Commandes et export CSV                                                    | Valeurs identiques au tableau ; fichier jamais écrasé |
| L13.05 | Atelier « Tableau de bord »                                                | Bout en bout, axe-core, 200 %                         |
| L13.06 | Réception du lot                                                           | Campagne Windows, installateur, vérification manuelle |

## 10. Essais de réception prévus

| Essai        | Scénario                                           | Attendu                                                        |
| ------------ | -------------------------------------------------- | -------------------------------------------------------------- |
| TEST-067.01  | Monter une carte, masquer une autre, relancer      | Disposition retrouvée                                          |
| TEST-067.02  | Scène « Un deux trois »                            | 3 mots                                                         |
| TEST-067.04  | Exporter avec « 30 jours » et notes incluses       | Le fichier porte la période, le périmètre et les mêmes valeurs |
| TEST-068.01  | Aucun objectif                                     | Aucun rappel, aucune notification                              |
| TEST-068.02  | Enregistrements à 23 h 59 et 0 h 01, fuseau changé | Chaque mot dans le bon jour                                    |
| TEST-068.03  | Objectif 1 000 mots, 250 écrits                    | 25 %                                                           |
| TEST-068.04  | Exporter en CSV                                    | Valeurs et période identiques au tableau                       |
| Restauration | Restaurer une version plus courte                  | Aucun mot « écrit » ce jour-là pour la restauration            |

## 11. Historique

| Version | Date       | Objet                                                     |
| ------- | ---------- | --------------------------------------------------------- |
| 1.0     | 2027-01-02 | Création (étape L13.01), choix A à D validés par l'auteur |
