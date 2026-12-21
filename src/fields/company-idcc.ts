import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_IDCC_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_IDCC_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'idccListe',
  label: 'IDCC (SIRENE)',
  type: FieldType.TEXT,
  description: "Conventions collectives déclarées pour l'établissement.",
  icon: 'IconFileText',
  isNullable: true,
});
