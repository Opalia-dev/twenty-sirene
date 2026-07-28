import type { RestApiClient } from 'twenty-client-sdk/rest';

import { toProperName } from 'src/utils/insee-codes';
import type { Dirigeant } from 'src/utils/recherche-entreprises';

/** Garde-fou : au-delà, on n'inonde pas le CRM depuis une seule fiche. */
const MAX_PEOPLE_PER_COMPANY = 25;

type PersonRecord = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
};

export type DirigeantsSyncResult = {
  created: number;
  skipped: number;
  errors: string[];
};

type NamedDirigeant = {
  firstName: string;
  lastName: string;
  jobTitle: string | null;
};

const dedupeKey = (firstName: string, lastName: string) =>
  `${lastName.toLocaleLowerCase('fr-FR')}|${firstName.toLocaleLowerCase('fr-FR')}`;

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

    const key = dedupeKey(firstName ?? '', lastName);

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

/**
 * Crée dans Twenty les dirigeants personnes physiques manquants et les rattache
 * à l'entreprise.
 *
 * Les personnes déjà rattachées ne sont jamais modifiées : on ne crée que ce
 * qui manque, pour ne pas écraser un contact enrichi à la main. Un échec de
 * création n'interrompt pas le reste de l'enrichissement.
 */
export const syncDirigeants = async (
  client: RestApiClient,
  companyId: string,
  dirigeants: Dirigeant[] | undefined,
): Promise<DirigeantsSyncResult> => {
  const result: DirigeantsSyncResult = { created: 0, skipped: 0, errors: [] };
  const candidates = toNamedDirigeants(dirigeants ?? []);

  if (candidates.length === 0) {
    return result;
  }

  const existingResponse = await client.get<{ data?: { people?: PersonRecord[] } }>(
    `/rest/people?filter=companyId[eq]:${companyId}&limit=200`,
  );
  const existingKeys = new Set(
    (existingResponse?.data?.people ?? []).map((person) =>
      dedupeKey(person.name?.firstName ?? '', person.name?.lastName ?? ''),
    ),
  );

  const missing = candidates.filter(
    (candidate) => !existingKeys.has(dedupeKey(candidate.firstName, candidate.lastName)),
  );

  result.skipped = candidates.length - missing.length;

  for (const candidate of missing.slice(0, MAX_PEOPLE_PER_COMPANY)) {
    try {
      await client.post('/rest/people', {
        name: { firstName: candidate.firstName, lastName: candidate.lastName },
        jobTitle: candidate.jobTitle ?? undefined,
        companyId,
      });
      result.created += 1;
    } catch (error) {
      result.errors.push(
        `${candidate.firstName} ${candidate.lastName} : ${(error as Error).message}`,
      );
    }
  }

  if (missing.length > MAX_PEOPLE_PER_COMPANY) {
    result.errors.push(
      `${missing.length - MAX_PEOPLE_PER_COMPANY} dirigeant(s) non créé(s) : plafond de ${MAX_PEOPLE_PER_COMPANY} par entreprise.`,
    );
  }

  return result;
};
