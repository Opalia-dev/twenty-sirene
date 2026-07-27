import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'dateCreationEntreprise',
  label: 'Date de création (RCS)',
  type: FieldType.DATE_TIME,
});
