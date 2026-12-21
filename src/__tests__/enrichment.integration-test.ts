import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { afterEach, describe, expect, it } from 'vitest';

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  COMPLETE_COMPANY_PROFILE_ROUTE,
} from 'src/constants/universal-identifiers';

// Interroge la vraie API publique, sur une grande entreprise au SIREN stable.
const DANONE_SIREN = '552032534';

type CompanyResult = {
  id: string;
  siren: string | null;
  siret: string | null;
  codeNaf: string | null;
  opcoAssocie: string | null;
  nomSirene: string | null;
  nomAVerifier: boolean;
};

type PersonResult = { id: string };

const createdCompanyIds: string[] = [];

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`${process.env.TWENTY_API_URL}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.TWENTY_API_KEY}`,
      'content-type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`${method} ${path} : HTTP ${response.status} ${text}`);
  }

  return JSON.parse(text) as T;
};

const createCompany = async (data: Record<string, unknown>): Promise<string> => {
  const response = await request<{ data: { createCompany: { id: string } } }>(
    'POST',
    '/rest/companies',
    data,
  );
  const { id } = response.data.createCompany;
  createdCompanyIds.push(id);

  return id;
};

const getCompany = async (id: string): Promise<CompanyResult> =>
  (await request<{ data: { company: CompanyResult } }>('GET', `/rest/companies/${id}?depth=0`)).data
    .company;

const getPeople = async (companyId: string): Promise<PersonResult[]> =>
  (
    await request<{ data: { people: PersonResult[] } }>(
      'GET',
      `/rest/people?depth=0&filter=companyId[eq]:${companyId}`,
    )
  ).data.people;

const waitFor = async <T>(read: () => Promise<T>, isReady: (value: T) => boolean): Promise<T> => {
  const deadline = Date.now() + 60_000;

  for (;;) {
    const value = await read();

    if (isReady(value) || Date.now() > deadline) {
      return value;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
};

const setCreateDirigeants = async (value: boolean) => {
  const client = new MetadataApiClient();
  const { findOneApplication } = await client.query({
    findOneApplication: {
      __args: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
      id: true,
    },
  });

  await client.mutation({
    updateOneApplicationVariable: {
      __args: { key: 'CREATE_DIRIGEANTS', value: String(value), applicationId: findOneApplication.id },
    },
  });
};

afterEach(async () => {
  for (const id of createdCompanyIds.splice(0)) {
    await request('DELETE', `/rest/companies/${id}`);
  }
});

describe('enrichissement sur un vrai Twenty', () => {
  it('complète une entreprise créée avec un SIREN, sans créer ses dirigeants', async () => {
    const id = await createCompany({ name: 'Danone', siren: DANONE_SIREN });
    const company = await waitFor(
      () => getCompany(id),
      ({ siret }) => Boolean(siret),
    );

    expect(company.siret).toMatch(new RegExp(`^${DANONE_SIREN}`));
    expect(company.codeNaf).toBeTruthy();
    expect(company.opcoAssocie).toBeTruthy();
    expect(company.nomSirene).toMatch(/danone/i);
    expect(company.nomAVerifier).toBe(false);
    expect(await getPeople(id)).toHaveLength(0);
  });

  it('signale un SIREN qui appartient à une autre société', async () => {
    const id = await createCompany({ name: 'Boulangerie Dupont', siren: DANONE_SIREN });
    const company = await waitFor(
      () => getCompany(id),
      ({ nomSirene }) => Boolean(nomSirene),
    );

    expect(company.nomAVerifier).toBe(true);
  });

  it('crée les dirigeants avec la commande quand le réglage est activé', async () => {
    await setCreateDirigeants(true);

    try {
      const id = await createCompany({ name: 'Danone' });
      await request('PATCH', `/rest/companies/${id}`, { siren: DANONE_SIREN });
      await waitFor(
        () => getCompany(id),
        ({ siret }) => Boolean(siret),
      );

      const result = await request<{ success: boolean; reason?: string }>(
        'POST',
        `/s${COMPLETE_COMPANY_PROFILE_ROUTE}`,
        { companyId: id },
      );
      expect(result).toMatchObject({ success: true });

      const people = await waitFor(
        () => getPeople(id),
        ({ length }) => length > 0,
      );
      expect(people.length).toBeGreaterThan(0);
    } finally {
      await setCreateDirigeants(false);
    }
  });
});
