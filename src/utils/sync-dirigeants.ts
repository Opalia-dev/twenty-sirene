import type { RestApiClient } from 'twenty-client-sdk/rest';

import { toProperName } from 'src/utils/insee-codes';
import type { Dirigeant } from 'src/utils/recherche-entreprises';

/** Garde-fou : au-delà, on n'inonde pas le CRM depuis une seule fiche. */
const MAX_PEOPLE_PER_COMPANY = 25;

/** Plafond de la recherche d'homonymes ; au-delà le nom n'est pas discriminant. */
const EXISTING_PEOPLE_LOOKUP_LIMIT = 200;

type PersonRecord = {
  id: string;
  companyId?: string | null;
  jobTitle?: string | null;
  name?: { firstName?: string | null; lastName?: string | null } | null;
};

export type DirigeantsSyncResult = {
  /** Personnes créées de toutes pièces. */
  created: number;
  /** Personnes déjà présentes sans entreprise, rattachées à celle-ci. */
  linked: number;
  /** Personnes déjà présentes et déjà rattachées : laissées intactes. */
  skipped: number;
  /** Homonymes multiples : on ne devine pas laquelle est la bonne. */
  ambiguous: string[];
  errors: string[];
};

type NamedDirigeant = {
  firstName: string;
  lastName: string;
  jobTitle: string | null;
};

const dedupeKey = (firstName?: string | null, lastName?: string | null) =>
  `${(lastName ?? '').trim().toLocaleLowerCase('fr-FR')}|${(firstName ?? '')
    .trim()
    .toLocaleLowerCase('fr-FR')}`;

/**
 * Les entrées « personne morale » sont des sociétés (souvent des commissaires
 * aux comptes) : elles n'ont pas leur place dans l'objet Person.
 */
const toNamedDirigeants = (dirigeants: Dirigeant[]): NamedDirigeant[] => {
  const seen = new Set<string>();
  const result: NamedDirigeant[] = [];

  for (const dirigeant of dirigeants) {
    if (dirigeant.type_dirigeant !== 'personne physique') {
      continue;
    }

    const lastName = toProperName(dirigeant.nom);
    const firstName = toProperName(dirigeant.prenoms);

    if (!lastName) {
      continue;
    }

    const key = dedupeKey(firstName, lastName);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push({
      firstName: firstName ?? '',
      lastName,
      jobTitle: dirigeant.qualite?.trim() || null,
    });
  }

  return result;
};

/** Caractères qui casseraient la syntaxe de liste `[a,b,c]` du filtre REST. */
const isFilterListSafe = (value: string) => !/[,[\]]/.test(value);

/**
 * Recherche les personnes déjà présentes dans le CRM portant l'un des noms
 * visés — toutes entreprises confondues, et pas seulement celles rattachées à
 * l'entreprise en cours : c'est ce qui évite de recréer un dirigeant déjà
 * saisi ailleurs.
 */
const findExistingPeople = async (
  client: RestApiClient,
  candidates: NamedDirigeant[],
): Promise<PersonRecord[]> => {
  const lastNames = [...new Set(candidates.map((candidate) => candidate.lastName))];
  const safeNames = lastNames.filter(isFilterListSafe);
  const unsafeNames = lastNames.filter((name) => !isFilterListSafe(name));
  const found: PersonRecord[] = [];

  if (safeNames.length > 0) {
    const filter = `name.lastName[in]:[${safeNames.map(encodeURIComponent).join(',')}]`;
    const response = await client.get<{ data?: { people?: PersonRecord[] } }>(
      `/rest/people?depth=0&filter=${filter}&limit=${EXISTING_PEOPLE_LOOKUP_LIMIT}`,
    );
    found.push(...(response?.data?.people ?? []));
  }

  // Les noms contenant une virgule ou un crochet sont interrogés un à un.
  for (const name of unsafeNames) {
    const response = await client.get<{ data?: { people?: PersonRecord[] } }>(
      `/rest/people?depth=0&filter=name.lastName[ilike]:${encodeURIComponent(name)}&limit=${EXISTING_PEOPLE_LOOKUP_LIMIT}`,
    );
    found.push(...(response?.data?.people ?? []));
  }

  return found;
};

/**
 * Crée dans Twenty les dirigeants personnes physiques manquants et les rattache
 * à l'entreprise.
 *
 * Une personne déjà présente n'est jamais recréée. Si elle n'a pas encore
 * d'entreprise, elle est simplement rattachée à celle-ci ; si elle en a déjà
 * une, elle est laissée intacte — on ne déplace pas un contact existant. Les
 * homonymes multiples sont signalés plutôt qu'arbitrés. Un échec de création
 * n'interrompt pas le reste de l'enrichissement.
 */
export const syncDirigeants = async (
  client: RestApiClient,
  companyId: string,
  dirigeants: Dirigeant[] | undefined,
): Promise<DirigeantsSyncResult> => {
  const result: DirigeantsSyncResult = {
    created: 0,
    linked: 0,
    skipped: 0,
    ambiguous: [],
    errors: [],
  };
  const candidates = toNamedDirigeants(dirigeants ?? []);

  if (candidates.length === 0) {
    return result;
  }

  const existingPeople = await findExistingPeople(client, candidates);
  const existingByKey = new Map<string, PersonRecord[]>();

  for (const person of existingPeople) {
    const key = dedupeKey(person.name?.firstName, person.name?.lastName);
    existingByKey.set(key, [...(existingByKey.get(key) ?? []), person]);
  }

  let createdCount = 0;

  for (const candidate of candidates) {
    const matches = existingByKey.get(dedupeKey(candidate.firstName, candidate.lastName)) ?? [];
    const fullName = `${candidate.firstName} ${candidate.lastName}`.trim();

    if (matches.length > 1) {
      result.ambiguous.push(fullName);
      continue;
    }

    const [existing] = matches;

    if (existing) {
      if (existing.companyId) {
        result.skipped += 1;
        continue;
      }

      try {
        // La qualité n'est posée que sur un intitulé vide : on complète le
        // rattachement sans écraser un poste déjà renseigné.
        await client.patch(`/rest/people/${existing.id}?depth=0`, {
          companyId,
          ...(candidate.jobTitle && !existing.jobTitle?.trim()
            ? { jobTitle: candidate.jobTitle }
            : {}),
        });
        result.linked += 1;
      } catch (error) {
        result.errors.push(`${fullName} (rattachement) : ${(error as Error).message}`);
      }

      continue;
    }

    if (createdCount >= MAX_PEOPLE_PER_COMPANY) {
      result.errors.push(
        `${fullName} non créé : plafond de ${MAX_PEOPLE_PER_COMPANY} créations par entreprise.`,
      );
      continue;
    }

    try {
      await client.post('/rest/people?depth=0', {
        name: { firstName: candidate.firstName, lastName: candidate.lastName },
        jobTitle: candidate.jobTitle ?? undefined,
        companyId,
      });
      createdCount += 1;
      result.created += 1;
    } catch (error) {
      result.errors.push(`${fullName} : ${(error as Error).message}`);
    }
  }

  return result;
};
