import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CREATE_DIRIGEANTS_VARIABLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// `aboutDescription` n'est pas déclaré ici : le CLI le remplit avec le contenu
// du README.md à la racine du projet.
export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,

  applicationVariables: {
    CREATE_DIRIGEANTS: {
      universalIdentifier: CREATE_DIRIGEANTS_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Créer les dirigeants dans People',
      description:
        "Ajoute les dirigeants publiés au répertoire et les rattache à l'entreprise. Ce sont des données personnelles : à activer seulement si vous en avez l'usage.",
      type: FieldType.BOOLEAN,
      value: false,
    },
  },

  // Métadonnées marketplace
  author: 'Opalia',
  category: 'Enrichment',
  logo: 'public/logo.svg',
  issueReportUrl: 'https://github.com/Opalia-dev/twenty-app-siren/issues',
  emailSupport: 'contact@opalia.dev',
});
