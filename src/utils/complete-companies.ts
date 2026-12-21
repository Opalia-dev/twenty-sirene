export type CompletionResult = {
  success: boolean;
  matchedName?: string;
  siren?: string;
  hasNameMismatch?: boolean;
  reason?: string;
};

export type CompletionIssue = { companyId: string; reason: string };

type CompleteCompaniesOptions = {
  complete: (companyId: string) => Promise<CompletionResult>;
  onProgress: (done: number) => void;
  shouldStop: () => boolean;
  /** Ménage les limites de débit de l'API publique et de Twenty. */
  pauseMs?: number;
};

/** Traite les fiches une par une ; un échec n'interrompt pas les suivantes. */
export const completeCompanies = async (
  companyIds: string[],
  { complete, onProgress, shouldStop, pauseMs = 1000 }: CompleteCompaniesOptions,
): Promise<{ succeeded: number; failures: CompletionIssue[]; warnings: CompletionIssue[] }> => {
  let succeeded = 0;
  const failures: CompletionIssue[] = [];
  const warnings: CompletionIssue[] = [];

  for (const [index, companyId] of companyIds.entries()) {
    if (shouldStop()) {
      break;
    }

    try {
      const result = await complete(companyId);

      if (result.success) {
        succeeded += 1;

        if (result.hasNameMismatch) {
          warnings.push({ companyId, reason: `Nom à vérifier : ${result.matchedName}` });
        }
      } else {
        failures.push({ companyId, reason: result.reason ?? 'Échec sans précision.' });
      }
    } catch (error) {
      failures.push({ companyId, reason: (error as Error).message });
    }

    onProgress(index + 1);

    if (index < companyIds.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
  }

  return { succeeded, failures, warnings };
};
