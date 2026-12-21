import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_NOM_SIRENE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_NOM_SIRENE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'nomSirene',
  label: 'Nom officiel (SIRENE)',
  type: FieldType.TEXT,
  description: "Nom de l'entreprise au répertoire SIRENE.",
  icon: 'IconCertificate',
  isNullable: true,
});
