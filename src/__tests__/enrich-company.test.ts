import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { enrichCompany } from 'src/utils/enrich-company';

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));

vi.mock('twenty-client-sdk/rest', () => ({
  RestApiClient: class {
    get = get;
    patch = patch;
  },
}));

const { syncDirigeants } = vi.hoisted(() => ({
  syncDirigeants: vi.fn(async () => ({
    created: 1,
    linked: 0,
    skipped: 0,
    ambiguous: [],
    errors: [],
  })),
}));

vi.mock('src/utils/sync-dirigeants', () => ({ syncDirigeants }));

const RESULT = {
  siren: '111111111',
  nom_complet: 'OPALIA',
  siege: { siret: '11111111100011', liste_idcc: ['1486'] },
};

const givenCompany = (company: Record<string, unknown>) =>
  get.mockResolvedValue({ data: { company: { id: 'c', ...company } } });

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({ results: [RESULT] }) })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('enrichCompany', () => {
  it('complète par le nom et laisse les dirigeants à la passe suivante', async () => {
    vi.stubEnv('CREATE_DIRIGEANTS', 'true');
    givenCompany({ name: 'Opalia' });
    expect(await enrichCompany('c', { nameSearch: 'exact' })).toMatchObject({
      matchedBy: 'name',
      dirigeantsDeferred: true,
    });
    expect(patch.mock.lastCall?.[1]).toMatchObject({
      siret: '11111111100011',
      opcoAssocie: 'ATLAS',
    });
  });

  it.each([
    ['recherche par nom non autorisée', { name: 'Opalia' }, 'none' as const],
    ['identifiant invalide', { name: 'Opalia', siren: '12' }, 'exact' as const],
    ['entreprise étrangère', { name: 'Opalia', address: { addressCountry: 'Belgium' } }, 'exact' as const],
  ])("n'écrit rien : %s", async (_label, company, nameSearch) => {
    givenCompany(company);
    expect(await enrichCompany('c', { nameSearch })).toMatchObject({ success: false });
    expect(patch).not.toHaveBeenCalled();
  });

  it("s'arrête à la seconde passe, sans réécrire SIREN ni SIRET", async () => {
    givenCompany({ siren: '111111111', siret: '11111111100011', opcoAssocie: 'AKTO' });
    expect(await enrichCompany('c', { nameSearch: 'none' })).toMatchObject({
      dirigeantsDeferred: false,
    });
    const updates = patch.mock.lastCall?.[1];
    expect(updates).not.toHaveProperty('siren');
    expect(updates).not.toHaveProperty('siret');
    expect(updates).not.toHaveProperty('opcoAssocie');
  });

  it("n'écrit pas les champs absents de l'espace de travail", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          results: [{ ...RESULT, tranche_effectif_salarie: '11', finances: { '2024': { ca: 1000 } } }],
        }),
      })),
    );

    givenCompany({ siren: '111111111' });
    await enrichCompany('c', { nameSearch: 'none' });
    expect(patch.mock.lastCall?.[1]).not.toHaveProperty('employees');
    expect(patch.mock.lastCall?.[1]).not.toHaveProperty('annualRevenue');

    givenCompany({ siren: '111111111', employees: null, annualRevenue: null });
    await enrichCompany('c', { nameSearch: 'none' });
    expect(patch.mock.lastCall?.[1]).toMatchObject({
      employees: 10,
      annualRevenue: { amountMicros: '1000000000' },
    });
  });

  it("remonte la réponse de Twenty quand l'écriture échoue", async () => {
    givenCompany({ siren: '111111111' });
    patch.mockRejectedValueOnce(Object.assign(new Error('status 400'), { body: { m: 'cause' } }));
    await expect(enrichCompany('c', { nameSearch: 'none' })).rejects.toThrow('cause');
  });

  it("signale un SIREN qui appartient à une autre société, sans toucher aux dirigeants", async () => {
    vi.stubEnv('CREATE_DIRIGEANTS', 'true');
    givenCompany({ name: 'Solocal', siren: '111111111', siret: '11111111100011' });
    expect(await enrichCompany('c', { nameSearch: 'none' })).toMatchObject({
      hasNameMismatch: true,
      dirigeantsCreated: 0,
    });
    expect(patch.mock.lastCall?.[1]).toMatchObject({ nomSirene: 'OPALIA', nomAVerifier: true });
    expect(syncDirigeants).not.toHaveBeenCalled();
  });

  it.each([
    ['true', 1],
    ['false', 0],
  ])('ne crée les dirigeants que si le réglage le demande : %s', async (value, calls) => {
    vi.stubEnv('CREATE_DIRIGEANTS', value);
    givenCompany({ name: 'Opalia', siren: '111111111', siret: '11111111100011' });
    await enrichCompany('c', { nameSearch: 'none' });
    expect(syncDirigeants).toHaveBeenCalledTimes(calls);
  });

  it("recalcule l'OPCO quand le SIREN saisi contredit l'ancien SIRET", async () => {
    givenCompany({ siren: '111111111', siret: '22222222200022', opcoAssocie: 'AKTO' });
    await enrichCompany('c', { nameSearch: 'none' });
    expect(patch.mock.lastCall?.[1]).toMatchObject({ opcoAssocie: 'ATLAS' });
  });
});
