import { defineLogicFunction, HTTPMethod, type RoutePayload } from 'twenty-sdk/define';

import {
  COMPLETE_COMPANY_PROFILE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  COMPLETE_COMPANY_PROFILE_ROUTE,
} from 'src/constants/universal-identifiers';
import { enrichCompany } from 'src/utils/enrich-company';

type CompleteCompanyProfileBody = {
  companyId?: string;
  /** Traitement de plusieurs fiches : personne ne contrôle chaque nom trouvé. */
  isBulk?: boolean;
};

/** Complétion manuelle d'une fiche Company, appelée par « Compléter via SIRENE ». */
export default defineLogicFunction({
  universalIdentifier: COMPLETE_COMPANY_PROFILE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'completeCompanyProfile',
  description:
    "Recherche l'entreprise sur recherche-entreprises.api.gouv.fr et met à jour SIREN, SIRET, NAF, forme juridique, effectif, OPCO et adresse.",
  httpRouteTriggerSettings: {
    path: COMPLETE_COMPANY_PROFILE_ROUTE,
    httpMethod: HTTPMethod.POST,
    isAuthRequired: true,
  },

  handler: async (event: RoutePayload<CompleteCompanyProfileBody>) => {
    try {
      return await enrichCompany(event.body?.companyId, {
        nameSearch: event.body?.isBulk ? 'exact' : 'best',
      });
    } catch (error) {
      return { success: false, reason: (error as Error).message };
    }
  },
});
