import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_SIREN_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// Identifiant SIREN de l'entreprise (source: INSEE / API Recherche d'Entreprises)
export default defineField({
  universalIdentifier: COMPANY_SIREN_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'siren',
  label: 'SIREN',
  type: FieldType.TEXT,
  description: "Identifiant SIREN officiel de l'entreprise.",
  isNullable: true,
});
