import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_SIREN_LAST_SYNC_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_SIREN_LAST_SYNC_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'sirenLastSyncAt',
  label: 'Dernière synchro SIRENE',
  type: FieldType.DATE_TIME,
  description: "Horodatage de la dernière complétion réussie via l'API Recherche d'Entreprises.",
  isNullable: true,
});
