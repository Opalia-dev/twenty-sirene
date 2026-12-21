/** Formes juridiques ignorées dans la comparaison : « Opalia SAS » = « OPALIA ». */
const LEGAL_FORMS = new Set([
  'sa',
  'sas',
  'sasu',
  'sarl',
  'eurl',
  'sci',
  'snc',
  'scop',
  'selarl',
  'ei',
  'eirl',
]);

export type NamedCompany = {
  nom_complet?: string;
  nom_raison_sociale?: string | null;
};

/** Ignore accents, casse, ponctuation, espaces et forme juridique. */
export const normalizeCompanyName = (value?: string | null): string => {
  const words = (value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    // « S.A.S. » doit se lire « sas », et non « s a s ».
    .replace(/\./g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const significant = words.filter((word) => !LEGAL_FORMS.has(word));

  return (significant.length > 0 ? significant : words).join('');
};

/**
 * Ne retient une entreprise que si une seule porte exactement ce nom. Le
 * premier résultat de l'API est souvent un simple homonyme partiel, et une
 * erreur remplirait la fiche avec les dirigeants d'une autre société.
 */
export const pickExactNameMatch = <T extends NamedCompany>(
  name: string,
  results: T[],
): T | null => {
  const target = normalizeCompanyName(name);

  if (!target) {
    return null;
  }

  const matches = results.filter((result) =>
    [
      result.nom_raison_sociale,
      // `nom_complet` accole le sigle ou l'enseigne : « LA POSTE (LP) ».
      result.nom_complet?.replace(/\s*\(.*\)\s*$/, ''),
    ].some((candidate) => normalizeCompanyName(candidate) === target),
  );

  return matches.length === 1 ? matches[0] : null;
};
