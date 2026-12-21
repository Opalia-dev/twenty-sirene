import {
  defineLogicFunction,
  type DatabaseEventPayload,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { RestApiClient } from 'twenty-client-sdk/rest';

import { ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  buildCompanyUpdates,
  pickSearchIdentifier,
  searchCompanies,
  searchCompanyByExactName,
  willTriggerFollowUpPass,
  type CompanyRecord,
} from 'src/utils/recherche-entreprises';
import { syncDirigeants } from 'src/utils/sync-dirigeants';

const isForeign = (company: CompanyRecord): boolean => {
  const country = company.address?.addressCountry?.trim().toLowerCase();

  return Boolean(country) && country !== 'france' && country !== 'fr';
};

/**
 * Complète une fiche dès sa création : à partir du SIREN/SIRET s'il est saisi,
 * sinon du nom, à condition qu'une seule entreprise active le porte exactement.
 *
 * Écrire le SIREN/SIRET trouvé relance `autocompleteCompanyFromIdentifier`, qui
 * se charge alors des dirigeants.
 */
export default defineLogicFunction({
  universalIdentifier: ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'enrichCreatedCompany',
  description:
    "Complète une fiche Company à sa création, à partir de son SIREN/SIRET ou, à défaut, d'une correspondance exacte sur son nom.",
  databaseEventTriggerSettings: {
    eventName: 'company.created',
  },

  handler: async (event: DatabaseEventPayload<ObjectRecordCreateEvent<CompanyRecord>>) => {
    const company = event.properties.after;
    const companyId = event.recordId;
    const identifier = pickSearchIdentifier(company);
    const name = company.name?.trim();

    if (!identifier && (company.siren?.trim() || company.siret?.trim())) {
      return { skipped: true, reason: 'SIREN/SIRET saisi mais invalide : recherche par nom écartée.' };
    }

    if (!identifier && (!name || isForeign(company))) {
      return { skipped: true, reason: 'Ni identifiant ni nom exploitable, ou entreprise étrangère.' };
    }

    const result = identifier
      ? await searchCompanies(identifier)
      : await searchCompanyByExactName(name ?? '');

    if (!result) {
      return { skipped: true, reason: 'Aucune correspondance sûre trouvée.' };
    }

    const updates = buildCompanyUpdates(result, company, {
      preferSiret: identifier?.length === 14 ? identifier : null,
    });

    const client = new RestApiClient();
    await client.patch(`/rest/companies/${companyId}`, updates);

    const dirigeants = willTriggerFollowUpPass(updates)
      ? null
      : await syncDirigeants(client, companyId, result.dirigeants);

    return {
      success: true,
      matchedBy: identifier ? 'identifier' : 'name',
      siren: result.siren,
      updatedFieldNames: Object.keys(updates),
      dirigeantsCreated: dirigeants?.created ?? 0,
      dirigeantsErrors: dirigeants?.errors ?? [],
      dirigeantsDeferred: dirigeants === null,
    };
  },
});
