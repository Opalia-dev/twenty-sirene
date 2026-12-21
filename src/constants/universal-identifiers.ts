export const APP_DISPLAY_NAME = 'French Data Gouv API';
export const APP_DESCRIPTION =
  "Enrichissement des fiches Company à partir des données publiques de l'État français (API Recherche d'Entreprises — DINUM / Etalab).";
export const APPLICATION_UNIVERSAL_IDENTIFIER = '4f717962-0f10-48f5-b25e-2d906aa50a3c';
export const DEFAULT_ROLE_UNIVERSAL_IDENTIFIER = '05ef601b-70d9-466d-ac48-3fa8cd8f42c4';
// --- Champs SIRENE ajoutés sur l'objet standard Company ---
export const COMPANY_SIREN_FIELD_UNIVERSAL_IDENTIFIER = '6b3de541-36b7-4b4c-b80e-0e0be89652ef';
export const COMPANY_SIRET_FIELD_UNIVERSAL_IDENTIFIER = '1997ca08-3d36-427e-9547-db45296be073';
export const COMPANY_CODE_NAF_FIELD_UNIVERSAL_IDENTIFIER = '9650ce8c-f6cb-4e77-a6ff-3e46336700ad';
export const COMPANY_LIBELLE_NAF_FIELD_UNIVERSAL_IDENTIFIER =
  'af9d6cc2-febb-457b-9cda-9a75e7ec7a66';
export const COMPANY_FORME_JURIDIQUE_FIELD_UNIVERSAL_IDENTIFIER =
  'c7213f50-c9c1-413d-a86f-fbac2c760d8d';
export const COMPANY_DATE_CREATION_FIELD_UNIVERSAL_IDENTIFIER =
  'd9206896-4a16-43f0-b432-1300fdace11c';
export const COMPANY_SIREN_LAST_SYNC_FIELD_UNIVERSAL_IDENTIFIER =
  'dbe3f4c6-00c3-4903-becb-4823aa0c7e66';
export const COMPANY_OPCO_FIELD_UNIVERSAL_IDENTIFIER = 'd69f7ae7-a9f3-468f-9fd9-d8268960626c';
export const COMPANY_IDCC_FIELD_UNIVERSAL_IDENTIFIER = 'ce35f63d-a26d-4a55-a366-e3dafebb4a5d';
export const COMPANY_OPCO_SYNCED_AT_FIELD_UNIVERSAL_IDENTIFIER =
  '8fe63a8a-d598-4871-adb8-428831c36f2a';

// --- Enrichissement à la création d'une entreprise ---
export const ENRICH_CREATED_COMPANY_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  '5ba6d58d-cffd-4132-af91-2f6bd068c899';

// --- Complétion via l'API Recherche d'Entreprises ---
export const COMPLETE_COMPANY_PROFILE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  'd26a91c5-de3e-4ce9-ba7f-5aca82a231e6';
export const AUTOCOMPLETE_FROM_IDENTIFIER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  '7239f241-7825-4b21-bc47-1f21f2b91f9c';
export const COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER =
  'c38433ec-05ff-497f-ace5-9c4dac2d53f7';
export const COMPLETE_PROFILE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  'e72dfdb4-3c19-4db9-9bc5-d0c29aba095d';

/** Route HTTP exposée par la logic function, appelée côté front avec le préfixe `/s`. */
export const COMPLETE_COMPANY_PROFILE_ROUTE = '/siren/complete-company-profile';
