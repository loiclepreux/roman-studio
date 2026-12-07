# {{POC_ID}} — Registre des anomalies

## 1. Identification

| Propriété              | Valeur             |
| ---------------------- | ------------------ |
| Projet                 | Roman Studio       |
| Prototype              | {{POC_ID}}         |
| Intitulé               | {{POC_TITLE}}      |
| Version cible          | {{TARGET_VERSION}} |
| Version du registre    | 1.0                |
| Date de création       | À renseigner       |
| Dernière actualisation | À renseigner       |
| Responsable            | À renseigner       |

## 2. Objet du registre

Ce registre permet de documenter,
classifier, suivre et résoudre
les anomalies rencontrées.

Il conserve également les anomalies
corrigées, rejetées ou reportées.

## 3. Périmètre

Le registre couvre les anomalies liées :

- Au code expérimental.
- Aux dépendances.
- Aux données de test.
- Aux performances.
- À la sécurité.
- À l'intégrité des données.
- À la reproductibilité.
- À la documentation.
- Au protocole expérimental.

## 4. Références documentaires

| Document               | Version      | Référence    |
| ---------------------- | ------------ | ------------ |
| Cahier des charges     | À renseigner | À renseigner |
| Plan de pilotage       | À renseigner | À renseigner |
| Matrice de pilotage    | À renseigner | À renseigner |
| Protocole expérimental | À renseigner | À renseigner |
| Rapport de résultats   | À renseigner | À renseigner |

## 5. Identification des anomalies

Chaque anomalie possède
un identifiant unique et permanent.

Format :

`{{POC_ID}}-ANO-NNN`

Exemple :

`POC-02-ANO-001`

Un identifiant ne doit jamais être réutilisé.

Une anomalie réouverte conserve
son identifiant initial.

## 6. Classification par gravité

| Niveau | Désignation | Description                                    |
| ------ | ----------- | ---------------------------------------------- |
| G1     | Bloquante   | Risque critique ou impossibilité de poursuivre |
| G2     | Majeure     | Comportement essentiel incorrect               |
| G3     | Mineure     | Dysfonctionnement secondaire                   |
| G4     | Faible      | Défaut de faible impact                        |

La gravité doit être déterminée
selon les conséquences observées
ou raisonnablement démontrées.

## 7. Anomalies bloquantes

Une anomalie G1 peut notamment concerner :

- Une perte de données non maîtrisée.
- Une corruption de données.
- Une violation critique de confidentialité.
- Une opération destructive non maîtrisée.
- Une impossibilité de restaurer les données.
- Une impossibilité de poursuivre les essais
  dans des conditions acceptables.

L'expérimentation concernée doit être suspendue
jusqu'à maîtrise du risque.

## 8. Anomalies majeures

Une anomalie G2 peut notamment concerner :

- Un comportement essentiel incorrect.
- Une violation d'une exigence obligatoire.
- Un défaut important de robustesse.
- Un échec significatif de performance.
- Une incompatibilité empêchant
  l'utilisation normale de la solution.

Une anomalie majeure ouverte
empêche la réception du prototype.

## 9. Anomalies mineures

Une anomalie G3 concerne
un dysfonctionnement secondaire.

Elle ne doit pas compromettre :

- L'intégrité des données.
- La confidentialité.
- Les critères obligatoires.
- La fiabilité des résultats essentiels.

Un report nécessite une justification.

## 10. Anomalies de faible gravité

Une anomalie G4 peut notamment concerner :

- Un défaut visuel secondaire.
- Une incohérence documentaire.
- Un message peu explicite.
- Une amélioration mineure de présentation.

Un défaut documentaire compromettant
la reproductibilité ou la validation
doit recevoir une gravité supérieure.

## 11. Classification par priorité

| Priorité | Désignation | Traitement                   |
| -------- | ----------- | ---------------------------- |
| P0       | Immédiate   | Traitement sans délai        |
| P1       | Haute       | Traitement avant réception   |
| P2       | Normale     | Traitement planifié          |
| P3       | Basse       | Traitement selon opportunité |

Ces priorités concernent les anomalies.

Elles ne remplacent pas les niveaux
de criticité des exigences du projet.

## 12. Distinction entre gravité et priorité

La gravité représente
l'impact de l'anomalie.

La priorité représente
l'urgence de son traitement.

Une anomalie G1 reçoit normalement
une priorité P0.

Toute exception doit être justifiée.

La priorité ne peut pas être utilisée
pour contourner une condition de réception.

## 13. Catégories

| Code     | Catégorie             |
| -------- | --------------------- |
| FUNC     | Fonctionnement        |
| DATA     | Intégrité des données |
| SEC      | Sécurité              |
| PRIV     | Confidentialité       |
| PERF     | Performance           |
| COMP     | Compatibilité         |
| DEP      | Dépendances           |
| UI       | Interface utilisateur |
| TEST     | Tests                 |
| DOC      | Documentation         |
| ARCH     | Architecture          |
| BUILD    | Compilation           |
| INSTALL  | Installation          |
| RECOVERY | Récupération          |
| OTHER    | Autre                 |

Une anomalie peut appartenir
à plusieurs catégories.

## 14. Statuts

| Statut        | Signification                      |
| ------------- | ---------------------------------- |
| Signalée      | Anomalie enregistrée               |
| En analyse    | Investigation en cours             |
| Confirmée     | Anomalie reconnue                  |
| En correction | Correction en cours                |
| À vérifier    | Correction disponible              |
| Résolue       | Correction vérifiée                |
| Réouverte     | Anomalie de nouveau observée       |
| Reportée      | Traitement différé et justifié     |
| Rejetée       | Signalement non retenu et justifié |
| Doublon       | Anomalie déjà enregistrée          |

## 15. Cycle de traitement

Le cycle normal est :

1. Signalée.
2. En analyse.
3. Confirmée.
4. En correction.
5. À vérifier.
6. Résolue.

Les changements de statut
doivent être datés et justifiés.

Une anomalie ne doit pas être déclarée
résolue avant vérification de sa correction.

## 16. Inventaire des anomalies

| Identifiant  | Description  | Catégorie    | Gravité     | Priorité    | Statut     |
| ------------ | ------------ | ------------ | ----------- | ----------- | ---------- |
| À renseigner | À renseigner | À renseigner | Non évaluée | Non évaluée | Non évalué |

La ligne initiale est un emplacement
de modèle et ne constitue pas
une anomalie réellement détectée.

## 17. Fiche individuelle

Pour chaque anomalie, renseigner :

- Identifiant.
- Titre.
- Description.
- Date de découverte.
- Auteur du signalement.
- Catégories.
- Gravité.
- Priorité.
- Statut.
- Version du code concernée.
- Version du protocole concernée.
- Environnement.
- Essais associés.
- Exigences concernées.
- Conditions de reproduction.
- Résultat attendu.
- Résultat observé.
- Conséquences.
- Preuves.
- Cause identifiée.
- Correction envisagée.
- Correction réalisée.
- Tests de validation.
- Date de résolution.

## 18. Reproduction

Documenter précisément :

- Les prérequis.
- Les données fictives utilisées.
- L'état initial.
- Les commandes exécutées.
- Les actions effectuées.
- La fréquence d'apparition.
- Le comportement attendu.
- Le comportement observé.

Une anomalie non reproductible
ne doit pas être automatiquement rejetée.

## 19. Analyse des causes

Identifier lorsque cela est possible :

- La cause directe.
- La cause profonde.
- Les composants concernés.
- Les conditions déclenchantes.
- Les conséquences potentielles.
- Les comportements similaires.

Distinguer les causes démontrées
des hypothèses non vérifiées.

## 20. Analyse des impacts

| Domaine         | Impact     | Justification |
| --------------- | ---------- | ------------- |
| Fonctionnement  | Non évalué | À renseigner  |
| Intégrité       | Non évalué | À renseigner  |
| Sécurité        | Non évalué | À renseigner  |
| Confidentialité | Non évalué | À renseigner  |
| Performance     | Non évalué | À renseigner  |
| Compatibilité   | Non évalué | À renseigner  |
| Réception       | Non évalué | À renseigner  |

Identifier les autres prototypes
ou exigences potentiellement concernés.

## 21. Plan de correction

| Action       | Responsable  | Échéance     | Statut        |
| ------------ | ------------ | ------------ | ------------- |
| À renseigner | À renseigner | À renseigner | Non planifiée |

La correction doit traiter la cause
lorsque celle-ci est identifiée.

Une mesure de contournement
doit être explicitement distinguée
d'une correction définitive.

## 22. Traçabilité des corrections

| Anomalie     | Modification | Commit Git   | Date         |
| ------------ | ------------ | ------------ | ------------ |
| À renseigner | À renseigner | À renseigner | À renseigner |

Les modifications doivent pouvoir
être associées aux anomalies traitées.

## 23. Validation des corrections

| Anomalie     | Essai        | Résultat attendu | Résultat obtenu | Statut      |
| ------------ | ------------ | ---------------- | --------------- | ----------- |
| À renseigner | À renseigner | À renseigner     | Non évalué      | Non exécuté |

Une correction est considérée
comme vérifiée lorsque les essais
nécessaires ont été exécutés avec succès.

## 24. Tests de régression

Identifier les comportements
susceptibles d'être affectés
par chaque correction.

Les tests de régression doivent
vérifier que la correction
n'introduit pas de nouveaux défauts.

Conserver les résultats obtenus.

## 25. Réouverture

Une anomalie résolue doit être réouverte
si le comportement incorrect réapparaît.

La réouverture doit préciser :

- La date.
- La version concernée.
- Les conditions de reproduction.
- Les nouvelles preuves.
- Les conséquences observées.

Les informations historiques
doivent être conservées.

## 26. Gestion des doublons

Un doublon doit référencer
l'identifiant de l'anomalie principale.

Les preuves complémentaires utiles
doivent être conservées.

Aucun signalement ne doit être supprimé
uniquement parce qu'il constitue un doublon.

## 27. Rejet des signalements

Un signalement peut être rejeté
lorsque son analyse démontre
qu'il ne constitue pas une anomalie.

Le rejet doit être justifié.

L'absence de reproduction
ne constitue pas à elle seule
une justification suffisante.

## 28. Report des anomalies

| Anomalie     | Justification | Risque résiduel | Échéance     | Approbation |
| ------------ | ------------- | --------------- | ------------ | ----------- |
| À renseigner | À renseigner  | À renseigner    | À renseigner | En attente  |

Seules les anomalies G3 et G4
peuvent être reportées
dans le cadre d'une réception.

Aucun report ne doit compromettre
un critère obligatoire.

Le report doit être approuvé
et associé à une échéance.

## 29. Conservation des preuves

| Identifiant  | Anomalie     | Type         | Emplacement  | Empreinte    |
| ------------ | ------------ | ------------ | ------------ | ------------ |
| À renseigner | À renseigner | À renseigner | À renseigner | À renseigner |

Les preuves peuvent comprendre :

- Des journaux expurgés.
- Des résultats de tests.
- Des captures sur données fictives.
- Des mesures.
- Des empreintes SHA256.
- Des fichiers de reproduction synthétiques.

Aucune donnée personnelle
ou confidentielle ne doit être conservée
dans les preuves versionnées.

## 30. Synthèse quantitative

| Indicateur             | Nombre     |
| ---------------------- | ---------- |
| Anomalies enregistrées | Non évalué |
| Anomalies G1           | Non évalué |
| Anomalies G2           | Non évalué |
| Anomalies G3           | Non évalué |
| Anomalies G4           | Non évalué |
| Anomalies ouvertes     | Non évalué |
| Anomalies résolues     | Non évalué |
| Anomalies réouvertes   | Non évalué |
| Anomalies reportées    | Non évalué |
| Signalements rejetés   | Non évalué |
| Doublons               | Non évalué |

Les compteurs doivent correspondre
à l'inventaire réel.

Les doublons et signalements rejetés
doivent être distingués
des anomalies confirmées.

## 31. Conditions de réception

| Contrôle                         | Statut     |
| -------------------------------- | ---------- |
| Anomalies bloquantes résolues    | Non évalué |
| Anomalies majeures résolues      | Non évalué |
| Corrections vérifiées            | Non évalué |
| Tests de régression exécutés     | Non évalué |
| Reports justifiés et approuvés   | Non évalué |
| Critères obligatoires satisfaits | Non évalué |
| Preuves conservées               | Non évalué |

Aucune anomalie G1 ou G2 ouverte
n'est compatible avec la réception.

Les anomalies mineures reportées
ne doivent pas compromettre
les critères obligatoires.

## 32. Historique des modifications

| Date         | Anomalie     | Modification         | Responsable  |
| ------------ | ------------ | -------------------- | ------------ |
| À renseigner | À renseigner | Création du registre | À renseigner |

L'historique doit conserver
les décisions et changements de statut.

## 33. Conclusion

Le registre doit refléter
les anomalies réellement rencontrées.

L'absence de signalement
ne démontre pas à elle seule
l'absence de défaut.

La réception du prototype repose
sur les résultats expérimentaux,
les critères obligatoires
et les preuves disponibles.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
