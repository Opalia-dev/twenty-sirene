import { defineField, FieldType } from 'twenty-sdk/define';

// Identifiant SIREN de l'entreprise (source: INSEE / API Recherche d'Entreprises)
export default defineField({
  object: 'company',
  name: 'siren',
  label: 'SIREN',
  type: FieldType.TEXT,
  description: "Identifiant SIREN officiel de l'entreprise.",
});
