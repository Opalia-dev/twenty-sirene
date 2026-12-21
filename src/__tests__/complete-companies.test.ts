import { describe, expect, it, vi } from 'vitest';

import { completeCompanies } from 'src/utils/complete-companies';

const options = { onProgress: vi.fn(), shouldStop: () => false, pauseMs: 0 };

describe('completeCompanies', () => {
  it('continue après un refus ou une erreur, et les rapporte', async () => {
    const complete = vi
      .fn()
      .mockResolvedValueOnce({ success: false, reason: 'introuvable' })
      .mockRejectedValueOnce(new Error('réseau'))
      .mockResolvedValueOnce({ success: true, hasNameMismatch: true, matchedName: 'OVH' });

    expect(await completeCompanies(['a', 'b', 'c'], { ...options, complete })).toEqual({
      succeeded: 1,
      failures: [
        { companyId: 'a', reason: 'introuvable' },
        { companyId: 'b', reason: 'réseau' },
      ],
      warnings: [{ companyId: 'c', reason: 'Nom à vérifier : OVH' }],
    });
  });

  it("s'arrête à la demande", async () => {
    let stopped = false;
    const complete = vi.fn(async () => {
      stopped = true;

      return { success: true };
    });

    await completeCompanies(['a', 'b'], { ...options, complete, shouldStop: () => stopped });
    expect(complete).toHaveBeenCalledTimes(1);
  });
});
