import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'formeJuridique',
  label: 'Forme juridique',
  type: FieldType.TEXT,
});
