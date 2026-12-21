import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  isLikelySameName,
  normalizeCompanyName,
  pickExactNameMatch,
} from 'src/utils/company-name-matching';
import { buildOpcoUpdates, resolveOpco } from 'src/utils/opco';
import { buildCompanyUpdates, searchCompanyByExactName } from 'src/utils/recherche-entreprises';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('correspondance par nom', () => {
  it('ignore casse, accents, ponctuation et forme juridique', () => {
    expect(normalizeCompanyName('Opalia S.A.S.')).toBe(normalizeCompanyName('OPALIA'));
    expect(normalizeCompanyName('Fantaisies & Cie')).toBe('fantaisiesetcie');
    expect(normalizeCompanyName('Hôtel-Émeraude')).toBe('hotelemeraude');
  });

  it('retient une correspondance exacte et unique, même non classée première', () => {
    const results = [{ nom_complet: 'OPALIA CONSEIL' }, { nom_complet: 'OPALIA (OPA)' }];
    expect(pickExactNameMatch('Opalia', results)).toBe(results[1]);
  });

  it('refuse les homonymes et les correspondances partielles', () => {
    expect(pickExactNameMatch('Opalia', [{ nom_complet: 'OPALIA CONSEIL' }])).toBeNull();
    expect(
      pickExactNameMatch('Opalia', [{ nom_complet: 'OPALIA' }, { nom_complet: 'OPALIA SARL' }]),
    ).toBeNull();
    expect(pickExactNameMatch('  ', [{ nom_complet: '' }])).toBeNull();
  });
});

describe('contrôle du nom', () => {
  it.each([
    ['Terredeflandretourisme', 'OFFICE DE TOURISME TERRE DE FLANDRE', true],
    ['JLM', 'JLM MENUISERIE', true],
    ['Croix-Rouge française', 'CROIX ROUGE FRANCAISE (CRF)', true],
    ['Solocal', 'OVH', false],
    ['QSE Nord Formation', 'NORD FORMATION SERVICES', false],
  ])('%s / %s : %s', (name, officialName, expected) => {
    expect(isLikelySameName(name, [officialName])).toBe(expected);
  });
});

describe('OPCO', () => {
  it('déduit un OPCO, avec ou sans zéros de tête', () => {
    expect(resolveOpco(['1597'])).toBe('CONSTRUCTYS');
    expect(resolveOpco(['0018'])).toBe('OPCO_2I');
  });

  it('ne tranche pas entre deux OPCO ni sur une IDCC inconnue', () => {
    expect(resolveOpco(['1597', '1486'])).toBe('AUTRE_NON_IDENTIFIE');
    expect(resolveOpco(['9999'])).toBe('AUTRE_NON_IDENTIFIE');
  });

  it("préserve un OPCO existant, sauf si l'entreprise a changé", () => {
    expect(buildOpcoUpdates(['1597'], { opcoAssocie: 'ATLAS' })).toEqual({ idccListe: '1597' });
    expect(buildOpcoUpdates([], { opcoAssocie: 'ATLAS' }, true)).toMatchObject({
      idccListe: '',
      opcoAssocie: 'AUTRE_NON_IDENTIFIE',
    });
  });

  it("utilise la convention de l'établissement visé avant celle du siège", () => {
    const updates = buildCompanyUpdates(
      {
        siege: { siret: '11111111100011', liste_idcc: ['1486'] },
        matching_etablissements: [{ siret: '11111111100029', liste_idcc: ['1597'] }],
      },
      { id: '1' },
      { preferSiret: '11111111100029' },
    );
    expect(updates).toMatchObject({ opcoAssocie: 'CONSTRUCTYS', idccListe: '1597' });
  });
});

describe('appel API', () => {
  it('réessaie après un 429', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 429 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [{ siren: '1', nom_complet: 'OPALIA' }] }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const promise = searchCompanyByExactName('Opalia');
    await vi.runAllTimersAsync();

    expect((await promise)?.siren).toBe('1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
