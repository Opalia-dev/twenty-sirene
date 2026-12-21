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

/** Mots trop courants pour rapprocher deux noms d'entreprise. */
const GENERIC_WORDS = new Set([
  'association',
  'agence',
  'centre',
  'conseil',
  'ecole',
  'entreprise',
  'entreprises',
  'formation',
  'formations',
  'france',
  'francaise',
  'groupe',
  'nord',
  'services',
  'societe',
]);

const significantWords = (value?: string | null): string[] =>
  (value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !LEGAL_FORMS.has(word) && !GENERIC_WORDS.has(word));

/**
 * Rapprochement volontairement souple : il sert à signaler un SIREN qui
 * appartient à une tout autre société, pas à exiger le même nom. Un nom
 * commercial sans rapport avec le nom officiel sera signalé à tort.
 */
export const isLikelySameName = (
  name: string | null | undefined,
  officialNames: (string | null | undefined)[],
): boolean => {
  const compactName = normalizeCompanyName(name);

  return officialNames.some((officialName) => {
    const compactOfficialName = normalizeCompanyName(officialName);

    if (!compactName || !compactOfficialName) {
      return false;
    }

    const officialWords = significantWords(officialName);

    return (
      compactName === compactOfficialName ||
      significantWords(name).some((word) => officialWords.includes(word)) ||
      // « Terredeflandre » et « TERRE DE FLANDRE » : mots collés d'un côté.
      officialWords.some((word) => word.length > 4 && compactName.includes(word)) ||
      significantWords(name).some((word) => word.length > 4 && compactOfficialName.includes(word))
    );
  });
};
