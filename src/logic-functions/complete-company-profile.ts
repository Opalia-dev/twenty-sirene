import { defineLogicFunction, HTTPMethod, type RoutePayload } from 'twenty-sdk/define';
import { RestApiClient } from 'twenty-client-sdk/rest';

import {
  COMPLETE_COMPANY_PROFILE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  COMPLETE_COMPANY_PROFILE_ROUTE,
} from 'src/constants/universal-identifiers';
import {
  buildCompanyUpdates,
  getMatchedName,
  pickSearchIdentifier,
  searchCompanies,
  willTriggerFollowUpPass,
  type CompanyRecord,
} from 'src/utils/recherche-entreprises';
import { syncDirigeants } from 'src/utils/sync-dirigeants';

type CompleteCompanyProfileBody = {
  companyId?: string;
};

/**
 * Complétion manuelle d'une fiche Company via l'API Recherche d'Entreprises.
 *
 * Déclenchée par le bouton du panneau latéral. La recherche se fait sur le
 * SIREN/SIRET déjà saisi s'il y en a un, sinon sur la dénomination.
 */
export default defineLogicFunction({
  universalIdentifier: COMPLETE_COMPANY_PROFILE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'completeCompanyProfile',
  description:
    "Recherche l'entreprise sur recherche-entreprises.api.gouv.fr et met à jour SIREN, SIRET, NAF, forme juridique, effectif et adresse.",
  httpRouteTriggerSettings: {
    path: COMPLETE_COMPANY_PROFILE_ROUTE,
    httpMethod: HTTPMethod.POST,
    isAuthRequired: true,
  },

  handler: async (event: RoutePayload<CompleteCompanyProfileBody>) => {
    const companyId = event.body?.companyId;

    if (!companyId) {
      return { success: false, error: "Paramètre 'companyId' manquant." };
    }

    const client = new RestApiClient();

    const companyResponse = await client.get<{ data?: { company?: CompanyRecord } }>(
      `/rest/companies/${companyId}`,
    );
    const company = companyResponse?.data?.company;

    if (!company) {
      return { success: false, error: `Company ${companyId} introuvable.` };
    }

    const identifier = pickSearchIdentifier(company);
    const query = identifier ?? company.name?.trim() ?? '';

    if (!query) {
      return {
        success: false,
        error: "Ni SIREN/SIRET ni dénomination renseignés, impossible de rechercher.",
      };
    }

    let result;
    try {
      result = await searchCompanies(query);
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }

    if (!result) {
      return { success: false, error: 'Aucune entreprise correspondante trouvée.' };
    }

    const updates = buildCompanyUpdates(result, company, {
      preferSiret: identifier?.length === 14 ? identifier : null,
    });

    await client.patch(`/rest/companies/${companyId}`, updates);

    // Même règle que la complétion automatique : si ce patch réécrit
    // siren/siret, le déclencheur `company.updated` prend le relais et
    // synchronise les dirigeants. Sinon on s'en charge ici.
    const dirigeants = willTriggerFollowUpPass(updates)
      ? null
      : await syncDirigeants(client, companyId, result.dirigeants);

    return {
      success: true,
      matchedName: getMatchedName(result, company),
      siren: result.siren,
      dirigeantsCreated: dirigeants?.created ?? 0,
      dirigeantsLinked: dirigeants?.linked ?? 0,
      dirigeantsSkipped: dirigeants?.skipped ?? 0,
      dirigeantsAmbiguous: dirigeants?.ambiguous ?? [],
      dirigeantsErrors: dirigeants?.errors ?? [],
      dirigeantsDeferred: dirigeants === null,
    };
  },
});
