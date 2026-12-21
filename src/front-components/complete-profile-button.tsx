import { defineFrontComponent } from 'twenty-sdk/define';
import { enqueueSnackbar, useSelectedRecordIds } from 'twenty-sdk/front-component';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { useRef, useState } from 'react';

import {
  COMPLETE_COMPANY_PROFILE_ROUTE,
  COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import {
  completeCompanies,
  type CompletionIssue,
  type CompletionResult,
} from 'src/utils/complete-companies';

const callComplete = (companyId: string, isBulk: boolean) =>
  new RestApiClient().post<CompletionResult>(`/s${COMPLETE_COMPANY_PROFILE_ROUTE}`, {
    companyId,
    isBulk,
  });

/**
 * Panneau de la commande « Compléter via SIRENE », pour une ou plusieurs
 * fiches Company. La boucle tourne dans ce panneau : le fermer l'interrompt.
 */
const CompleteProfileButton = () => {
  const selectedRecordIds = useSelectedRecordIds();
  const count = selectedRecordIds.length;

  const [isRunning, setIsRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [issues, setIssues] = useState<CompletionIssue[]>([]);
  const shouldStopRef = useRef(false);

  const handleStart = async () => {
    // Copie figée : la sélection peut changer pendant le traitement.
    const companyIds = [...selectedRecordIds];
    const isBulk = companyIds.length > 1;
    let matched = '';

    shouldStopRef.current = false;
    setIsRunning(true);
    setIssues([]);
    setMessage(isBulk ? `0 / ${companyIds.length}` : 'Recherche en cours…');

    const result = await completeCompanies(companyIds, {
      complete: async (companyId) => {
        const response = await callComplete(companyId, isBulk);
        matched = `${response.matchedName} (SIREN ${response.siren})`;

        return response;
      },
      onProgress: (done) => {
        if (isBulk) {
          setMessage(`${done} / ${companyIds.length}`);
        }
      },
      shouldStop: () => shouldStopRef.current,
    });

    const processed = result.succeeded + result.failures.length;
    const summary = isBulk
      ? `${result.succeeded} complétée(s), ${result.warnings.length} à vérifier, ${result.failures.length} non complétée(s), ${companyIds.length - processed} non traitée(s).`
      : result.succeeded === 1
        ? `Complété : ${matched}`
        : 'Fiche non complétée.';

    setMessage(summary);
    setIssues([...result.failures, ...result.warnings]);
    setIsRunning(false);

    await enqueueSnackbar({
      message: summary,
      variant: result.failures.length + result.warnings.length === 0 ? 'success' : 'warning',
    });
  };

  return (
    <div style={{ padding: '8px 0' }}>
      <button onClick={handleStart} disabled={isRunning || count === 0}>
        {count > 1 ? `Compléter ${count} entreprises via SIRENE` : 'Compléter via SIRENE'}
      </button>
      {isRunning && count > 1 && (
        <button
          onClick={() => {
            shouldStopRef.current = true;
          }}
        >
          Arrêter
        </button>
      )}
      {count === 0 && (
        <div style={{ fontSize: 12, marginTop: 4 }}>
          Cochez les entreprises une à une ou page par page : « Tout sélectionner » n’est pas pris en
          charge.
        </div>
      )}
      {count > 1 && (
        <div style={{ fontSize: 12, marginTop: 4 }}>
          Gardez ce panneau ouvert. Sans SIREN ni SIRET, seul un nom exact et unique est retenu.
        </div>
      )}
      {message && <div style={{ fontSize: 12, marginTop: 4 }}>{message}</div>}
      {issues.map(({ companyId, reason }) => (
        <div key={companyId} style={{ fontSize: 12, marginTop: 4, color: '#c0392b' }}>
          {count > 1 && <a href={`/object/company/${companyId}`}>Ouvrir la fiche</a>} {reason}
        </div>
      ))}
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'complete-profile-button',
  description: "Complétion d'une ou plusieurs fiches Company via l'API Recherche d'Entreprises",
  component: CompleteProfileButton,
});
