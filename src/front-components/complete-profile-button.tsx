import { defineFrontComponent } from 'twenty-sdk/define';
import { enqueueSnackbar, useSelectedRecordIds } from 'twenty-sdk/front-component';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { useState } from 'react';

import {
  COMPLETE_COMPANY_PROFILE_ROUTE,
  COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

type CompleteProfileResult = {
  success: boolean;
  matchedName?: string;
  siren?: string;
  error?: string;
};

/**
 * Bouton affiché dans le panneau latéral d'une fiche Company (via le
 * command menu item associé). Déclenche manuellement la complétion via
 * l'API Recherche d'Entreprises.
 */
const CompleteProfileButton = () => {
  const selectedRecordIds = useSelectedRecordIds();
  const companyId = selectedRecordIds.length === 1 ? selectedRecordIds[0] : null;

  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');

  const handleClick = async () => {
    if (!companyId) {
      setStatus('error');
      setMessage('Sélectionnez une seule entreprise.');
      return;
    }

    setStatus('loading');

    try {
      const result = await new RestApiClient().post<CompleteProfileResult>(
        `/s${COMPLETE_COMPANY_PROFILE_ROUTE}`,
        { companyId },
      );

      if (result.success) {
        setStatus('done');
        setMessage(`Complété : ${result.matchedName} (SIREN ${result.siren})`);
        await enqueueSnackbar({ message: 'Fiche complétée via SIRENE.', variant: 'success' });
      } else {
        setStatus('error');
        setMessage(result.error ?? 'Échec de la complétion.');
      }
    } catch {
      setStatus('error');
      setMessage("Erreur d'appel à l'API.");
    }
  };

  return (
    <div style={{ padding: '8px 0' }}>
      <button onClick={handleClick} disabled={status === 'loading' || !companyId}>
        {status === 'loading' ? 'Recherche en cours…' : 'Compléter via SIRENE'}
      </button>
      {message && (
        <div
          style={{
            fontSize: 12,
            marginTop: 4,
            color: status === 'error' ? '#c0392b' : '#2e7d32',
          }}
        >
          {message}
        </div>
      )}
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: COMPLETE_PROFILE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'complete-profile-button',
  description: "Bouton de complétion d'une fiche Company via l'API Recherche d'Entreprises",
  component: CompleteProfileButton,
});
