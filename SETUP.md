# Setup

## Prérequis

- Node.js (version indiquée dans `.nvmrc`)
- Yarn 4
- Un Twenty de test en 2.53.0 ou plus ([guide du serveur local](https://docs.twenty.com/developers/extend/apps/getting-started/local-server))

## Développer

```bash
yarn install
yarn twenty auth login --url https://mon-twenty-de-test --name dev
yarn twenty app apply --create --remote dev
yarn twenty app dev --remote dev
```

## Vérifier

- `yarn lint` : analyse du code
- `yarn typecheck` : typage
- `yarn test:unit` : tests unitaires
- `yarn test` : tests d'intégration. Ils installent puis **désinstallent** l'app, données comprises : à réserver à un espace jetable, défini par `TWENTY_API_URL` et `TWENTY_API_KEY`.

## Livrer chez un client

```bash
yarn twenty app publish --private --remote client
yarn twenty app install --remote client
```
