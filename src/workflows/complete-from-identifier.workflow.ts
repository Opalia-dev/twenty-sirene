import { defineWorkflow, STANDARD_OBJECT } from 'twenty-sdk/define';

import {
  AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  COMPANY_SIREN_FIELD_UNIVERSAL_IDENTIFIER,
  COMPANY_SIRET_FIELD_UNIVERSAL_IDENTIFIER,
  IDENTIFIER_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER,
  IDENTIFIER_WORKFLOW_TRIGGER_UNIVERSAL_IDENTIFIER,
  IDENTIFIER_WORKFLOW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineWorkflow({
  universalIdentifier: IDENTIFIER_WORKFLOW_UNIVERSAL_IDENTIFIER,
  name: 'Compléter une entreprise et son OPCO à la saisie du SIREN/SIRET',
  version: {
    trigger: {
      universalIdentifier: IDENTIFIER_WORKFLOW_TRIGGER_UNIVERSAL_IDENTIFIER,
      type: 'DATABASE_EVENT',
      settings: {
        objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
        action: 'updated',
        fieldUniversalIdentifiers: [
          COMPANY_SIREN_FIELD_UNIVERSAL_IDENTIFIER,
          COMPANY_SIRET_FIELD_UNIVERSAL_IDENTIFIER,
        ],
      },
      nextStepIds: [IDENTIFIER_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER],
    },
    steps: [
      {
        universalIdentifier: IDENTIFIER_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER,
        name: "Compléter la fiche, l'OPCO et les dirigeants",
        type: 'LOGIC_FUNCTION',
        logicFunctionUniversalIdentifier:
          AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        input: { companyId: '{{trigger.recordId}}' },
        nextStepIds: [],
      },
    ],
  },
});
