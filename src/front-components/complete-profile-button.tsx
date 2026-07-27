import { defineFrontComponent } from 'twenty-sdk/define';
import { useState } from 'react';
// NOTE: le nom exact du hook d'appel de logic function est régénéré par le
// CLI (`yarn twenty dev`) dans le client typé de l'app — vérifiez son nom
// exact dans ./generated après le premier `sync`. Ci-dessous, le pattern
// documenté à ce jour.
import { useLogicFunction } from 'twenty-sdk/react';

/**
 * Bouton affiché dans le panneau latéral d'une fiche Company.
 * Déclenche manuellement la complétion via l'API Recherche d'Entreprises.
 */
export default defineFrontComponent({
  name: 'completeProfileButton',
  label: "Compléter via SIRENE",
  slot: 'company-record-side-panel',

  component: ({ record }: { record: { id: string; name?: string } }) => {
    const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
    const [message, setMessage] = useState<string>('');
    const completeProfile = useLogicFunction('completeCompanyProfile');

    const handleClick = async () => {
      setStatus('loading');
      try {
        const result = await completeProfile({ companyId: record.id });
        if (result.success) {
          setStatus('done');
          setMessage(`Complété : ${result.matchedName} (SIREN ${result.siren})`);
        } else {
          setStatus('error');
          setMessage(result.error ?? 'Échec de la complétion.');
        }
      } catch (err) {
        setStatus('error');
        setMessage("Erreur d'appel à l'API.");
      }
    };

    return (
      <div style={{ padding: '8px 0' }}>
        <button onClick={handleClick} disabled={status === 'loading'}>
          {status === 'loading' ? 'Recherche en cours…' : 'Compléter via SIRENE'}
        </button>
        {message && (
          <div style={{ fontSize: 12, marginTop: 4, color: status === 'error' ? '#c0392b' : '#2e7d32' }}>
            {message}
          </div>
        )}
      </div>
    );
  },
});
