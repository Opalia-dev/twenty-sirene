import { defineLogicFunction } from 'twenty-sdk/define';

/**
 * Complète une fiche Company avec les données officielles issues de
 * l'API Recherche d'Entreprises (https://recherche-entreprises.api.gouv.fr),
 * gratuite et sans authentification, gérée par la DINUM / Etalab.
 *
 * Déclenchement : manuel (bouton dans la fiche via un Front Component,
 * ou action de Workflow) plutôt qu'automatique à chaque modification,
 * pour éviter d'écraser des données par surprise.
 *
 * Entrée attendue : companyId (record à compléter).
 * Le nom utilisé pour la recherche est le champ "name" de la fiche.
 */
export default defineLogicFunction({
  name: 'completeCompanyProfile',
  label: "Compléter le profil entreprise (API gouv.fr)",
  description:
    "Recherche l'entreprise par sa dénomination sur recherche-entreprises.api.gouv.fr et met à jour SIREN, SIRET, NAF, forme juridique, effectif et adresse.",

  handler: async ({ input, api }: { input: { companyId: string }; api: any }) => {
    const { companyId } = input;

    const company = await api.company.findById(companyId);
    if (!company) {
      return { success: false, error: `Company ${companyId} introuvable.` };
    }

    const query = encodeURIComponent(company.name ?? '');
    if (!query) {
      return { success: false, error: "Le champ 'name' de la fiche est vide, impossible de rechercher." };
    }

    const url = `https://recherche-entreprises.api.gouv.fr/search?q=${query}&per_page=1`;
    const response = await fetch(url, { headers: { accept: 'application/json' } });

    if (!response.ok) {
      return { success: false, error: `Appel API échoué (HTTP ${response.status}).` };
    }

    const data = await response.json();
    const result = data?.results?.[0];

    if (!result) {
      return { success: false, error: 'Aucune entreprise correspondante trouvée.' };
    }

    const siege = result.siege ?? {};

    const updates: Record<string, unknown> = {
      siren: result.siren ?? null,
      siret: siege.siret ?? null,
      codeNaf: result.activite_principale ?? null,
      libelleNaf: result.libelle_activite_principale ?? null,
      formeJuridique: result.nature_juridique ?? null,
      trancheEffectif: result.tranche_effectif_salarie ?? null,
      dateCreationEntreprise: result.date_creation ?? null,
      sirenLastSyncAt: new Date().toISOString(),
    };

    // Complète aussi l'adresse standard du siège si elle est vide
    if (!company.addressStreet1 && siege.adresse) {
      updates.addressStreet1 = siege.adresse;
      updates.addressCity = siege.libelle_commune ?? undefined;
      updates.addressPostcode = siege.code_postal ?? undefined;
      updates.addressCountry = 'France';
    }

    await api.company.update(companyId, updates);

    return {
      success: true,
      matchedName: result.nom_complet ?? result.nom_raison_sociale ?? company.name,
      siren: result.siren,
    };
  },
});
