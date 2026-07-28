import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_TRANCHE_EFFECTIF_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_TRANCHE_EFFECTIF_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'trancheEffectif',
  label: 'Tranche effectif salarié',
  type: FieldType.TEXT,
  isNullable: true,
});
