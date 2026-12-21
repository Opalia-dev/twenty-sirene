# French Data Gouv API

Enrichit vos fiches **Company** avec les données publiques du répertoire officiel des entreprises françaises. Aucune clé d'API, aucun compte, aucun coût.

## Fonctionnement

**Automatique** — saisissez un **SIREN** (9 chiffres) ou un **SIRET** (14 chiffres) sur une fiche : le reste se complète dans la foulée. Si vous indiquez un SIRET d'établissement, c'est cet établissement qui sert de référence, pas le siège.

**À la création** — une nouvelle entreprise est complétée à partir de son SIREN/SIRET s'il est saisi, sinon de son nom. Dans ce second cas, elle ne l'est que si **une seule** entreprise française active porte exactement ce nom ; en cas d'homonymes, la fiche reste intacte.

**Manuel** — sélectionnez une ou plusieurs entreprises, ouvrez le menu de commandes (`⌘K`) et lancez **« Compléter via SIRENE »**. La recherche part de l'identifiant s'il est renseigné, de la dénomination sinon. Avec plusieurs fiches, elles sont traitées une par une tant que le panneau reste ouvert, et une fiche sans identifiant n'est complétée que sur un nom exact et unique.

Les deux automatismes sont des workflows Twenty, installés et activés avec l'app :

- « Enrichir une entreprise à sa création »
- « Compléter une entreprise et son OPCO à la saisie du SIREN/SIRET »

Ils ne sont pas modifiables directement : dupliquez-les pour les adapter.

Une valeur absente de l'API n'écrase jamais une donnée déjà saisie, et l'adresse n'est renseignée que si elle est vide.

## Champs renseignés sur Company

| Champ                   | Source                                  |
| ----------------------- | --------------------------------------- |
| SIREN                   | `siren`                                 |
| SIRET (siège)           | `siege.siret`                           |
| Code NAF/APE            | `activite_principale`                   |
| Forme juridique         | `nature_juridique` — code INSEE         |
| Date de création (RCS)  | `date_creation`                         |
| Employees               | `tranche_effectif_salarie` — borne basse de la tranche, si vide |
| Annual Revenue          | `finances` — CA du dernier exercice publié, si vide |
| Adresse du siège        | `siege` — si le champ est vide          |
| Dernière synchro SIRENE | horodatage local                        |

L'effectif et le chiffre d'affaires alimentent les champs **Employees** et **Annual Revenue**, s'ils existent dans l'espace de travail (**Employees** n'est plus créé par défaut par les Twenty récents). L'INSEE ne publiant que des tranches, `employees` reçoit la borne basse (code `42` → `1000`, pour « 1 000 à 1 999 salariés »). Ces deux champs, souvent renseignés à la main avec plus de précision, ne sont écrits que s'ils sont vides.

L'API ne renvoie que des **codes** INSEE, jamais leurs libellés : la forme juridique s'affiche donc `5599` et non « SA à conseil d'administration ». Le champ **Activité principale** (libellé NAF) reste vide pour la même raison — l'alimenter demanderait d'embarquer la nomenclature NAF de l'INSEE.

## OPCO

L'OPCO est déduit des conventions collectives (IDCC) déclarées pour l'établissement. La table embarquée ne couvre pas toutes les conventions : si aucune n'est reconnue, ou si elles mènent à des OPCO différents, le champ indique « Autre / non identifié ». Vérifiez alors sur [quel-est-mon-opco.francecompetences.fr](https://quel-est-mon-opco.francecompetences.fr).

Un OPCO déjà renseigné n'est jamais remplacé, sauf si le SIREN de la fiche change.

## Dirigeants

Les dirigeants personnes physiques sont créés dans **People** et rattachés à l'entreprise, avec leur nom, prénom et qualité (`Directeur Général`, `Administrateur`…) en intitulé de poste. Les noms, renvoyés en majuscules par l'API, sont remis en casse de nom propre.

**Une personne déjà présente dans le CRM n'est jamais recréée.** La recherche d'homonymes porte sur tout le carnet d'adresses, pas seulement sur les contacts de l'entreprise en cours, et compare nom + prénom sans tenir compte de la casse :

- personne inconnue → elle est créée et rattachée ;
- personne connue mais sans entreprise → elle est rattachée à celle-ci, et sa qualité renseigne l'intitulé de poste s'il était vide ;
- personne déjà rattachée à une entreprise → laissée intacte, on ne déplace pas un contact existant ;
- plusieurs homonymes → aucun n'est touché, le cas est remonté dans `dirigeantsAmbiguous`.

Les dirigeants « personne morale » (souvent des commissaires aux comptes) sont ignorés — ce sont des sociétés, pas des contacts. Un plafond de 25 créations par entreprise évite qu'une seule fiche n'inonde le CRM.

L'API ne fournit **ni email ni téléphone**, pour les dirigeants comme pour l'entreprise : ces champs restent à votre charge.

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
