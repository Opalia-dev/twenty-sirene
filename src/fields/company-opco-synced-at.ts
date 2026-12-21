import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_OPCO_SYNCED_AT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_OPCO_SYNCED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'opcoSyncedAt',
  label: 'Détermination OPCO (SIRENE)',
  type: FieldType.DATE_TIME,
  description: "Date de la dernière détermination automatique de l'OPCO.",
  icon: 'IconRefresh',
  isNullable: true,
});
