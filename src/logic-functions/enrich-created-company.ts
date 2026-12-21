import { defineLogicFunction } from 'twenty-sdk/define';

import { ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { enrichCompany } from 'src/utils/enrich-company';

/** Étape du workflow « Enrichir une entreprise à sa création ». */
export default defineLogicFunction({
  universalIdentifier: ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'enrichCreatedCompany',
  description:
    "Complète une fiche Company à partir de son SIREN/SIRET ou, à défaut, d'une correspondance exacte sur son nom.",
  workflowActionTriggerSettings: {
    label: 'Enrichir une entreprise (identifiant ou nom)',
    inputSchema: [{ type: 'object', properties: { companyId: { type: 'string' } } }],
  },
  handler: (params: { companyId?: string }) =>
    enrichCompany(params.companyId, { allowNameSearch: true }),
});
