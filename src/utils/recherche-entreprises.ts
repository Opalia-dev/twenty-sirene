/**
 * Client minimal de l'API Recherche d'Entreprises (DINUM / Etalab).
 * Gratuite, sans authentification : https://recherche-entreprises.api.gouv.fr
 *
 * Partagé entre la complétion manuelle (route HTTP) et la complétion
 * automatique (événements base de données sur Company).
 */

import { pickExactNameMatch } from 'src/utils/company-name-matching';
import { effectifCodeToEmployees, eurosToAmountMicros } from 'src/utils/insee-codes';
import { buildOpcoUpdates } from 'src/utils/opco';

const RECHERCHE_ENTREPRISES_URL = 'https://recherche-entreprises.api.gouv.fr/search';

/** Maximum accepté par l'API : il faut voir les homonymes pour les écarter. */
const NAME_SEARCH_PAGE_SIZE = 25;

const MAX_ATTEMPTS = 3;

export type CompanyAddress = {
  addressStreet1?: string | null;
  addressStreet2?: string | null;
  addressCity?: string | null;
  addressPostcode?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
};

export type CompanyRecord = {
  id: string;
  name?: string | null;
  siren?: string | null;
  siret?: string | null;
  codeNaf?: string | null;
  libelleNaf?: string | null;
  formeJuridique?: string | null;
  dateCreationEntreprise?: string | null;
  opcoAssocie?: string | null;
  idccListe?: string | null;
  employees?: number | null;
  annualRevenue?: { amountMicros?: string | null; currencyCode?: string | null } | null;
  address?: CompanyAddress | null;
};

export type Dirigeant = {
  nom?: string;
  prenoms?: string;
  denomination?: string;
  siren?: string;
  qualite?: string;
  annee_de_naissance?: string;
  date_de_naissance?: string;
  nationalite?: string | null;
  type_dirigeant?: 'personne physique' | 'personne morale' | string;
};

type Etablissement = {
  siret?: string;
  adresse?: string;
  numero_voie?: string;
  indice_repetition?: string;
  type_voie?: string;
  libelle_voie?: string;
  complement_adresse?: string;
  code_postal?: string;
  libelle_commune?: string;
  liste_idcc?: string[] | null;
  nom_commercial?: string | null;
  liste_enseignes?: string[] | null;
};

/**
 * `adresse` est l'adresse complète (voie + code postal + commune). On
 * reconstruit la seule voie pour ne pas dupliquer le code postal et la ville
 * dans `addressStreet1`.
 *
 * Seul `siege` expose les champs de voie structurés ; les entrées de
 * `matching_etablissements` n'ont que `adresse`, dont on retire alors le
 * suffixe « <code postal> <commune> ».
 */
const buildStreet = (etablissement: Etablissement): string | null => {
  const street = [
    [etablissement.numero_voie, etablissement.indice_repetition].filter(Boolean).join(''),
    etablissement.type_voie,
    etablissement.libelle_voie,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (street) {
    return street;
  }

  const suffix = [etablissement.code_postal, etablissement.libelle_commune]
    .filter(Boolean)
    .join(' ');
  const adresse = (etablissement.adresse ?? '').trim();

  if (suffix && adresse.endsWith(suffix)) {
    return adresse.slice(0, -suffix.length).trim() || null;
  }

  return adresse || null;
};

// NB: l'API ne renvoie que des *codes* (NAF, nature juridique, tranche
// d'effectif), jamais leurs libellés. Le champ `libelleNaf` n'est donc pas
// alimenté ici — il faudrait embarquer la nomenclature NAF de l'INSEE.
export type SearchResult = {
  siren?: string;
  nom_complet?: string;
  nom_raison_sociale?: string;
  sigle?: string | null;
  activite_principale?: string;
  nature_juridique?: string;
  tranche_effectif_salarie?: string;
  date_creation?: string;
  siege?: Etablissement;
  matching_etablissements?: Etablissement[];
  complements?: { liste_idcc?: string[] | null };
  dirigeants?: Dirigeant[];
  /** Exercices comptables indexés par année : `{ "2024": { ca, resultat_net } }`. */
  finances?: Record<string, { ca?: number | null; resultat_net?: number | null }>;
};

/** Chiffre d'affaires de l'exercice le plus récent publié. */
const getLatestChiffreAffaires = (result: SearchResult): number | null => {
  const years = Object.keys(result.finances ?? {}).sort();
  const latest = years[years.length - 1];

  if (!latest) {
    return null;
  }

  const ca = result.finances?.[latest]?.ca;

  return typeof ca === 'number' && ca > 0 ? ca : null;
};

/** SIREN = 9 chiffres, SIRET = 14 chiffres. Les espaces sont tolérés à la saisie. */
export const normalizeIdentifier = (value?: string | null): string | null => {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length === 9 || digits.length === 14 ? digits : null;
};

/**
 * Choisit l'identifiant de recherche le plus précis présent sur la fiche.
 *
 * Le SIRET l'emporte sur le SIREN dès lors qu'il en dérive (ses 9 premiers
 * chiffres) : sans cette règle, la passe déclenchée par notre propre écriture
 * du SIREN repartirait du siège et écraserait l'établissement saisi par
 * l'utilisateur. Si le SIREN saisi contredit le SIRET, c'est que l'on change
 * d'entreprise : le SIREN gagne et le SIRET sera recalculé.
 */
export const pickSearchIdentifier = (company: CompanyRecord): string | null => {
  const siret = normalizeIdentifier(company.siret);
  const siren = normalizeIdentifier(company.siren);

  if (siret?.length === 14 && (!siren || siret.startsWith(siren))) {
    return siret;
  }

  return siren ?? siret;
};

/**
 * L'API limite le débit : un import de fiches en masse déclenche une recherche
 * par fiche. On réessaie donc les refus temporaires (429 et 5xx).
 */
const fetchResults = async (params: Record<string, string>): Promise<SearchResult[]> => {
  const url = `${RECHERCHE_ENTREPRISES_URL}?${new URLSearchParams(params)}`;

  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, { headers: { accept: 'application/json' } });

    if (response.ok) {
      const data = await response.json();

      return data?.results ?? [];
    }

    const isTemporary = response.status === 429 || response.status >= 500;

    if (!isTemporary || attempt >= MAX_ATTEMPTS) {
      throw new Error(`Appel API échoué (HTTP ${response.status}).`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
};

export const searchCompanies = async (query: string): Promise<SearchResult | null> => {
  const [result] = await fetchResults({ q: query, per_page: '1' });

  return result ?? null;
};

/** Recherche automatique par nom : seule une correspondance exacte et unique est retenue. */
export const searchCompanyByExactName = async (name: string): Promise<SearchResult | null> => {
  const results = await fetchResults({
    q: name,
    per_page: String(NAME_SEARCH_PAGE_SIZE),
    etat_administratif: 'A',
  });

  return pickExactNameMatch(name, results);
};

/**
 * Construit le patch à appliquer sur la fiche Company.
 *
 * `siren`/`siret` ne sont inclus que s'ils diffèrent des valeurs déjà en base :
 * c'est ce qui empêche la complétion automatique de se redéclencher en boucle,
 * puisque son trigger n'écoute que ces deux champs.
 */
export const buildCompanyUpdates = (
  result: SearchResult,
  company: CompanyRecord,
  {
    preferSiret,
    companyChanged,
  }: { preferSiret?: string | null; companyChanged?: boolean } = {},
): Record<string, unknown> => {
  // Sur une recherche par SIRET, l'établissement visé n'est pas forcément le
  // siège. Hors de ce cas, `matching_etablissements` contient des
  // établissements arbitraires : on retombe donc toujours sur le siège.
  const etablissement =
    (preferSiret
      ? result.matching_etablissements?.find((e) => e.siret === preferSiret)
      : undefined) ??
    result.siege ??
    {};

  const updates: Record<string, unknown> = {
    sirenLastSyncAt: new Date().toISOString(),
  };

  // On n'écrit que ce que l'API renvoie réellement : une valeur absente ne doit
  // jamais effacer une donnée déjà saisie dans le CRM.
  const setIfPresent = (field: string, value: string | null | undefined) => {
    if (value !== null && value !== undefined && value !== '') {
      updates[field] = value;
    }
  };

  setIfPresent('codeNaf', result.activite_principale);
  setIfPresent('formeJuridique', result.nature_juridique);
  setIfPresent(
    'dateCreationEntreprise',
    result.date_creation ? new Date(result.date_creation).toISOString() : null,
  );

  // `employees` et `annualRevenue` sont des champs commerciaux que l'équipe
  // renseigne souvent à la main, avec plus de précision que la source publique
  // (l'INSEE ne donne qu'une tranche, et le CA est celui du dernier exercice
  // publié). On ne les alimente donc que s'ils sont vides, comme l'adresse.
  //
  // `undefined` signifie que le champ n'existe pas dans cet espace : `employees`
  // n'est plus un champ standard des Twenty récents, et l'écrire ferait échouer
  // toute la mise à jour (HTTP 400).
  const employees = effectifCodeToEmployees(result.tranche_effectif_salarie);
  if (employees !== null && company.employees === null) {
    updates.employees = employees;
  }

  const amountMicros = eurosToAmountMicros(getLatestChiffreAffaires(result));
  if (
    amountMicros !== null &&
    company.annualRevenue !== undefined &&
    !company.annualRevenue?.amountMicros
  ) {
    updates.annualRevenue = { amountMicros, currencyCode: 'EUR' };
  }

  if (result.siren && result.siren !== company.siren) {
    updates.siren = result.siren;
  }

  if (etablissement.siret && etablissement.siret !== company.siret) {
    updates.siret = etablissement.siret;
  }

  // La convention de l'établissement prime ; à défaut, celles de l'entreprise.
  const idccs = [
    etablissement.liste_idcc,
    result.complements?.liste_idcc,
    result.siege?.liste_idcc,
  ].find((list) => list && list.length > 0);
  Object.assign(updates, buildOpcoUpdates(idccs, company, companyChanged));

  // Complète l'adresse standard uniquement si elle est vide
  const street = buildStreet(etablissement);
  if (!company.address?.addressStreet1 && street) {
    updates.address = {
      ...(company.address ?? {}),
      addressStreet1: street,
      addressStreet2: etablissement.complement_adresse ?? company.address?.addressStreet2 ?? null,
      addressCity: etablissement.libelle_commune ?? null,
      addressPostcode: etablissement.code_postal ?? null,
      addressCountry: 'France',
    };
  }

  return updates;
};

/**
 * Écrire `siren` ou `siret` relance le déclencheur `company.updated`, qui
 * n'écoute que ces deux champs : une seconde passe suivra donc cette écriture.
 *
 * On s'en sert pour ne synchroniser les dirigeants que sur la passe terminale.
 * Sans cela, les deux passes tournent en parallèle et créent chacune les mêmes
 * personnes, la déduplication de la seconde s'exécutant avant que la première
 * n'ait commité ses créations.
 */
export const willTriggerFollowUpPass = (updates: Record<string, unknown>): boolean =>
  'siren' in updates || 'siret' in updates;

/** Tous les noms sous lesquels l'entreprise est connue du répertoire. */
export const getOfficialNames = (result: SearchResult): (string | null | undefined)[] => [
  result.nom_complet,
  result.nom_raison_sociale,
  result.sigle,
  ...[result.siege, ...(result.matching_etablissements ?? [])].flatMap((etablissement) => [
    etablissement?.nom_commercial,
    ...(etablissement?.liste_enseignes ?? []),
  ]),
];

export const getMatchedName = (result: SearchResult, company: CompanyRecord): string =>
  result.nom_complet ?? result.nom_raison_sociale ?? company.name ?? '';
