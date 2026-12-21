import { defineLogicFunction, type DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/define';
import { RestApiClient } from 'twenty-client-sdk/rest';

import { AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  buildCompanyUpdates,
  pickSearchIdentifier,
  searchCompanies,
  willTriggerFollowUpPass,
  type CompanyRecord,
} from 'src/utils/recherche-entreprises';
import { syncDirigeants } from 'src/utils/sync-dirigeants';

/**
 * Complète automatiquement la fiche dès qu'un SIREN ou un SIRET est saisi
 * (ou modifié) sur une Company.
 *
 * Boucle de mise à jour : le trigger n'écoute que `siren` et `siret`, et
 * `buildCompanyUpdates` n'écrit ces deux champs que s'ils diffèrent de la base.
 * Si l'utilisateur ne saisit qu'un SIREN, le premier passage écrit le SIRET du
 * siège et redéclenche donc la fonction une seconde fois ; ce second passage
 * trouve un SIRET déjà conforme, n'y touche plus, et la chaîne s'arrête.
 */
export default defineLogicFunction({
  universalIdentifier: AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'autocompleteCompanyFromIdentifier',
  description:
    "Complète automatiquement une fiche Company à la saisie d'un SIREN ou d'un SIRET, via recherche-entreprises.api.gouv.fr.",
  databaseEventTriggerSettings: {
    eventName: 'company.updated',
    updatedFields: ['siren', 'siret'],
  },

  handler: async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<CompanyRecord>>) => {
    const { before, after } = event.properties;
    const companyId = event.recordId;

    const identifier = pickSearchIdentifier(after ?? { id: companyId });

    if (!identifier) {
      return { skipped: true, reason: "Aucun SIREN/SIRET valide (9 ou 14 chiffres) sur la fiche." };
    }

    const result = await searchCompanies(identifier);

    if (!result) {
      return { skipped: true, reason: `Aucune entreprise trouvée pour l'identifiant ${identifier}.` };
    }

    const company: CompanyRecord = after ?? { id: companyId };
    const previousIdentifier = before ? pickSearchIdentifier(before) : null;
    const updates = buildCompanyUpdates(result, company, {
      preferSiret: identifier.length === 14 ? identifier : null,
      // Comparaison sur le SIREN : changer d'établissement n'est pas changer d'entreprise.
      companyChanged:
        previousIdentifier !== null && previousIdentifier.slice(0, 9) !== identifier.slice(0, 9),
    });

    const client = new RestApiClient();
    await client.patch(`/rest/companies/${companyId}`, updates);

    // Une passe qui réécrit siren/siret en déclenche une autre : on laisse
    // celle-ci s'occuper des dirigeants, pour ne les créer qu'une fois.
    const dirigeants = willTriggerFollowUpPass(updates)
      ? null
      : await syncDirigeants(client, companyId, result.dirigeants);

    return {
      success: true,
      identifier,
      updatedFieldNames: Object.keys(updates),
      dirigeantsCreated: dirigeants?.created ?? 0,
      dirigeantsLinked: dirigeants?.linked ?? 0,
      dirigeantsSkipped: dirigeants?.skipped ?? 0,
      dirigeantsAmbiguous: dirigeants?.ambiguous ?? [],
      dirigeantsErrors: dirigeants?.errors ?? [],
      dirigeantsDeferred: dirigeants === null,
    };
  },
});
