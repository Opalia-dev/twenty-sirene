import { defineWorkflow, STANDARD_OBJECT } from 'twenty-sdk/define';

import {
  CREATED_COMPANY_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER,
  CREATED_COMPANY_WORKFLOW_TRIGGER_UNIVERSAL_IDENTIFIER,
  CREATED_COMPANY_WORKFLOW_UNIVERSAL_IDENTIFIER,
  ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// Garder `export default defineWorkflow(...)` : passer par une variable
// intermédiaire fait disparaître le workflow du paquet, sans erreur de build.
export default defineWorkflow({
  universalIdentifier: CREATED_COMPANY_WORKFLOW_UNIVERSAL_IDENTIFIER,
  name: 'Enrichir une entreprise à sa création',
  version: {
    trigger: {
      universalIdentifier: CREATED_COMPANY_WORKFLOW_TRIGGER_UNIVERSAL_IDENTIFIER,
      type: 'DATABASE_EVENT',
      settings: {
        objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
        action: 'created',
      },
      nextStepIds: [CREATED_COMPANY_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER],
    },
    steps: [
      {
        universalIdentifier: CREATED_COMPANY_WORKFLOW_STEP_UNIVERSAL_IDENTIFIER,
        name: 'Rechercher dans SIRENE et compléter la fiche',
        type: 'LOGIC_FUNCTION',
        logicFunctionUniversalIdentifier:
          ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        input: { companyId: '{{trigger.recordId}}' },
        nextStepIds: [],
      },
    ],
  },
});
