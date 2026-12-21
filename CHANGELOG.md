# Changelog

All notable changes to this application are documented in this file.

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
