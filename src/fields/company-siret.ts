import { defineField, FieldType } from 'twenty-sdk/define';

// SIRET de l'établissement siège
export default defineField({
  object: 'company',
  name: 'siret',
  label: 'SIRET (siège)',
  type: FieldType.TEXT,
  description: "SIRET de l'établissement siège social.",
});
