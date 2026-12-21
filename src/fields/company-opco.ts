import { defineField, FieldType, STANDARD_OBJECT } from 'twenty-sdk/define';

import { COMPANY_OPCO_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// Nommé `opcoAssocie` et non `opco`, pour ne pas entrer en conflit avec un champ
// `opco` déjà créé à la main dans l'espace de travail.
export default defineField({
  universalIdentifier: COMPANY_OPCO_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECT.company.universalIdentifier,
  name: 'opcoAssocie',
  label: 'OPCO (SIRENE)',
  type: FieldType.SELECT,
  description: "OPCO déduit de la convention collective (IDCC) de l'établissement.",
  icon: 'IconBuildingBank',
  isNullable: true,
  options: [
    { value: 'AFDAS', label: 'Afdas', position: 0, color: 'blue' },
    { value: 'AKTO', label: 'Akto', position: 1, color: 'green' },
    { value: 'ATLAS', label: 'Atlas', position: 2, color: 'purple' },
    { value: 'CONSTRUCTYS', label: 'Constructys', position: 3, color: 'orange' },
    { value: 'OPCO_EP', label: 'OPCO EP', position: 4, color: 'pink' },
    { value: 'OPCO_MOBILITES', label: 'OPCO Mobilités', position: 5, color: 'turquoise' },
    { value: 'OPCO_2I', label: 'OPCO 2i', position: 6, color: 'yellow' },
    { value: 'OPCO_SANTE', label: 'OPCO Santé', position: 7, color: 'red' },
    { value: 'OPCOMMERCE', label: 'Opcommerce', position: 8, color: 'sky' },
    { value: 'UNIFORMATION', label: 'Uniformation', position: 9, color: 'gray' },
    { value: 'OCAPIAT', label: 'Ocapiat', position: 10, color: 'brown' },
    { value: 'AUTRE_NON_IDENTIFIE', label: 'Autre / non identifié', position: 11, color: 'gray' },
  ],
});
