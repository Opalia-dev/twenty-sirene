import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  object: 'company',
  name: 'sirenLastSyncAt',
  label: 'Dernière synchro SIRENE',
  type: FieldType.DATE_TIME,
  description: "Horodatage de la dernière complétion réussie via l'API Recherche d'Entreprises.",
});
