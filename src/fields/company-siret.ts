import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_SIRET_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// SIRET de l'établissement siège
export default defineField({
  universalIdentifier: COMPANY_SIRET_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'siret',
  label: 'SIRET (siège)',
  type: FieldType.TEXT,
  description: "SIRET de l'établissement siège social.",
  isNullable: true,
});
