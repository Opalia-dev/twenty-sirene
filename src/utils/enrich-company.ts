import { RestApiClient } from 'twenty-client-sdk/rest';

import {
  buildCompanyUpdates,
  getMatchedName,
  normalizeIdentifier,
  pickSearchIdentifier,
  searchCompanies,
  searchCompanyByExactName,
  willTriggerFollowUpPass,
  type CompanyRecord,
} from 'src/utils/recherche-entreprises';
import { syncDirigeants } from 'src/utils/sync-dirigeants';

const isForeign = (company: CompanyRecord): boolean => {
  const country = company.address?.addressCountry?.trim().toLowerCase();

  return Boolean(country) && country !== 'france' && country !== 'fr';
};

/** Un SIRET qui ne dérive pas du SIREN vient de l'entreprise précédente. */
const hasChangedCompany = (company: CompanyRecord): boolean => {
  const siren = normalizeIdentifier(company.siren)?.slice(0, 9);
  const siret = normalizeIdentifier(company.siret);

  return Boolean(siren && siret && !siret.startsWith(siren));
};

/**
 * Recherche par nom, quand la fiche n'a pas d'identifiant :
 * - `none` : jamais ;
 * - `exact` : seulement si une seule entreprise active porte exactement ce nom ;
 * - `best` : premier résultat, réservé au cas où l'utilisateur voit le nom trouvé.
 */
export type NameSearch = 'none' | 'exact' | 'best';

/**
 * Traitement commun aux workflows et à la commande « Compléter via SIRENE ».
 *
 * Écrire le SIREN/SIRET trouvé déclenche le workflow de mise à jour, qui se
 * charge alors des dirigeants : ils ne sont ainsi créés qu'une fois.
 */
export const enrichCompany = async (
  companyId: string | undefined,
  { nameSearch }: { nameSearch: NameSearch },
) => {
  if (!companyId) {
    return { success: false, reason: "Paramètre 'companyId' manquant." };
  }

  const client = new RestApiClient();
  const response = await client.get<{ data?: { company?: CompanyRecord } }>(
    `/rest/companies/${companyId}`,
  );
  const company = response?.data?.company;

  if (!company) {
    return { success: false, reason: `Company ${companyId} introuvable.` };
  }

  const identifier = pickSearchIdentifier(company);
  const name = company.name?.trim();
  const hasInvalidIdentifier =
    !identifier && Boolean(company.siren?.trim() || company.siret?.trim());

  if (hasInvalidIdentifier) {
    return { success: false, reason: 'SIREN/SIRET invalide (9 ou 14 chiffres attendus).' };
  }

  if (!identifier && (nameSearch === 'none' || !name || isForeign(company))) {
    return { success: false, reason: 'Ni identifiant ni nom exploitable, ou entreprise étrangère.' };
  }

  const result =
    identifier || nameSearch === 'best'
      ? await searchCompanies(identifier ?? name ?? '')
      : await searchCompanyByExactName(name ?? '');

  if (!result) {
    return { success: false, reason: 'Aucune correspondance sûre trouvée.' };
  }

  const updates = buildCompanyUpdates(result, company, {
    preferSiret: identifier?.length === 14 ? identifier : null,
    companyChanged: hasChangedCompany(company),
  });

  try {
    await client.patch(`/rest/companies/${companyId}`, updates);
  } catch (error) {
    // Le message du client ne donne que le code HTTP : la cause est dans `body`.
    const { message, body } = error as Error & { body?: unknown };
    throw new Error(
      `${message} | champs : ${Object.keys(updates).join(', ')} | réponse : ${JSON.stringify(body)}`,
    );
  }

  const dirigeants = willTriggerFollowUpPass(updates)
    ? null
    : await syncDirigeants(client, companyId, result.dirigeants);

  return {
    success: true,
    matchedBy: identifier ? 'identifier' : 'name',
    matchedName: getMatchedName(result, company),
    siren: result.siren,
    updatedFieldNames: Object.keys(updates),
    dirigeantsCreated: dirigeants?.created ?? 0,
    dirigeantsLinked: dirigeants?.linked ?? 0,
    dirigeantsSkipped: dirigeants?.skipped ?? 0,
    dirigeantsAmbiguous: dirigeants?.ambiguous ?? [],
    dirigeantsErrors: dirigeants?.errors ?? [],
    dirigeantsDeferred: dirigeants === null,
  };
};
