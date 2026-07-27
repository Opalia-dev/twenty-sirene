import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'codeNaf',
  label: 'Code NAF/APE',
  type: FieldType.TEXT,
});
