import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'trancheEffectif',
  label: 'Tranche effectif salarié',
  type: FieldType.TEXT,
});
