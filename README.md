# French Data Gouv API

Enrichit vos fiches **Company** avec les données publiques du répertoire officiel des entreprises françaises. Aucune clé d'API, aucun compte, aucun coût.

## Fonctionnement

**Automatique** — saisissez un **SIREN** (9 chiffres) ou un **SIRET** (14 chiffres) sur une fiche : le reste se complète dans la foulée. Si vous indiquez un SIRET d'établissement, c'est cet établissement qui sert de référence, pas le siège.

**Manuel** — sélectionnez une entreprise, ouvrez le menu de commandes (`⌘K`) et lancez **« Compléter via SIRENE »**. La recherche part de l'identifiant s'il est renseigné, de la dénomination sinon.

Une valeur absente de l'API n'écrase jamais une donnée déjà saisie, et l'adresse n'est renseignée que si elle est vide.

## Champs renseignés sur Company

| Champ                     | Source                            |
| ------------------------- | --------------------------------- |
| SIREN                     | `siren`                           |
| SIRET (siège)             | `siege.siret`                     |
| Code NAF/APE              | `activite_principale`             |
| Forme juridique           | `nature_juridique` — code INSEE   |
| Tranche effectif salarié  | `tranche_effectif_salarie` — code INSEE |
| Date de création (RCS)    | `date_creation`                   |
| Adresse du siège          | `siege` — si le champ est vide    |
| Dernière synchro SIRENE   | horodatage local                  |

L'API ne renvoie que des **codes** INSEE, jamais leurs libellés : la forme juridique s'affiche donc `5599` et non « SA à conseil d'administration ». Le champ **Activité principale** (libellé NAF) reste vide pour la même raison — l'alimenter demanderait d'embarquer la nomenclature NAF de l'INSEE.

## Source des données

[API Recherche d'Entreprises](https://api.gouv.fr/les-api/api-recherche-entreprises) — service public opéré par la **DINUM**, adossé au répertoire SIRENE de l'INSEE et aux données du RNE. Les informations sont celles publiées par l'administration : elles peuvent différer de ce que déclare l'entreprise.

- Endpoint : `https://recherche-entreprises.api.gouv.fr`
- Licence : [Licence Ouverte / Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)
- Ni authentification ni quota commercial ; l'API applique une limite de débit publique.

## Développement

Instructions d'installation dans [SETUP.md](SETUP.md). Les changements notables sont dans [CHANGELOG.md](CHANGELOG.md).

Le workflow `Publish` (`.github/workflows/publish.yml`) publie l'app sur npm avec provenance via [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) :

1. Sur npmjs.com, déclarez ce dépôt comme trusted publisher du package, en pointant sur le workflow `publish.yml`.
2. Incrémentez la version dans `package.json`, puis poussez un tag (`git tag v1.0.0 && git push --tags`) ou lancez le workflow manuellement.

## En savoir plus

- [Documentation Twenty Apps](https://docs.twenty.com/developers/extend/apps/getting-started/quick-start)
- [Référence CLI twenty-sdk](https://www.npmjs.com/package/twenty-sdk)
