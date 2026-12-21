import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_NOM_A_VERIFIER_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_NOM_A_VERIFIER_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'nomAVerifier',
  label: 'Nom à vérifier (SIRENE)',
  type: FieldType.BOOLEAN,
  description:
    'Coché quand le nom de la fiche ne ressemble pas au nom officiel : le SIREN appartient peut-être à une autre société.',
  icon: 'IconAlertTriangle',
  defaultValue: false,
});
