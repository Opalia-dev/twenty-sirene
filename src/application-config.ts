import { defineApplication } from 'twenty-sdk/define';

import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// `aboutDescription` n'est pas déclaré ici : le CLI le remplit avec le contenu
// du README.md à la racine du projet.
export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,

  // Métadonnées marketplace
  author: 'Opalia',
  category: 'Enrichment',
  logo: 'public/logo.svg',
  issueReportUrl: 'https://gitlab.opalia.dev/opalia/twenty-app-siren/-/issues',
  emailSupport: 'contact@opalia.dev',
});
