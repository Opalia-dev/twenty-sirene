import { defineLogicFunction } from 'twenty-sdk/define';

import { AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { enrichCompany } from 'src/utils/enrich-company';

/**
 * Étape du workflow « Compléter une entreprise et son OPCO à la saisie du SIREN/SIRET ».
 *
 * Boucle de mise à jour : le workflow n'écoute que `siren` et `siret`, et
 * `buildCompanyUpdates` n'écrit ces deux champs que s'ils diffèrent de la base.
 * Un SIREN seul entraîne donc une seconde passe, qui n'y touche plus.
 */
export default defineLogicFunction({
  universalIdentifier: AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'autocompleteCompanyFromIdentifier',
  description:
    'Complète une fiche Company à partir de son SIREN ou de son SIRET, via recherche-entreprises.api.gouv.fr.',
  workflowActionTriggerSettings: {
    label: 'Compléter une entreprise (SIREN/SIRET)',
    inputSchema: [{ type: 'object', properties: { companyId: { type: 'string' } } }],
  },
  handler: (params: { companyId?: string }) =>
    enrichCompany(params.companyId, { allowNameSearch: false }),
});
