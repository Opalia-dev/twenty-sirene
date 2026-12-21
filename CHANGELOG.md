# Changelog

All notable changes to this application are documented in this file.

## 0.5.2

- Correction des liens vers le dépôt GitHub.

## 0.5.1

- Nouveau logo.
- Liens vers le dépôt GitHub public et son suivi des anomalies.

## 0.5.0

- L'app s'appelle désormais « SIRENE pour Twenty ».
- **Changement de comportement** : les dirigeants ne sont plus créés par défaut. Activez « Créer les dirigeants dans People » dans les réglages de l'app pour les retrouver.
- Nouveaux champs « Nom officiel (SIRENE) » et « Nom à vérifier (SIRENE) », pour repérer un SIREN qui appartient à une autre société.
- Permissions réduites à Company et People, sans suppression.
- Ajout de la licence MIT.

## 0.4.0

- « Compléter via SIRENE » traite plusieurs entreprises sélectionnées, une par une, avec progression, arrêt et liste des échecs.
- En lot, une fiche sans SIREN ni SIRET n'est complétée que si une seule entreprise active porte exactement son nom.
- Un SIREN ou SIRET mal formé est signalé, au lieu d'être ignoré au profit d'une recherche par nom.

## 0.3.1

- Les champs absents de l'espace de travail (`employees` sur les Twenty récents) ne sont plus écrits : ils faisaient échouer toute la mise à jour.
- Les erreurs d'écriture affichent la réponse de Twenty et les champs concernés.

## 0.3.0

- Les automatisations sont livrées sous forme de workflows visibles dans Twenty, avec leur historique d'exécutions. Elles remplacent les déclencheurs internes.
- Twenty 2.53.0 ou plus est requis.
- Passage au SDK 2.53.0 et au nouveau CLI (`yarn twenty app publish` au lieu de `yarn twenty app:publish`).

## 0.2.0

- Enrichissement dès la création d'une entreprise, par SIREN/SIRET ou par correspondance exacte et unique sur le nom.
- Nouveaux champs OPCO, IDCC et date de détermination de l'OPCO.
- Nouvel essai automatique quand l'API publique refuse temporairement une requête.

## 0.1.0

- Initial application scaffolded with [`create-twenty-app`](https://www.npmjs.com/package/create-twenty-app)
