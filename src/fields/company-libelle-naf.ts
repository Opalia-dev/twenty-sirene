import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'libelleNaf',
  label: 'Activité principale',
  type: FieldType.TEXT,
});
