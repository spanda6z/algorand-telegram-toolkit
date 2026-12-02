import type { RuleResult } from '../types.js';

/**
 * Clawback address set → bad.
 */
export function checkClawbackAddress(clawback: string | null | undefined): RuleResult {
  const hasClawback = Boolean(
    clawback && clawback !== '' && clawback !== 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ'
  );
  return {
    rule: 'clawback_address',
    score: hasClawback ? 0 : 100,
    weight: 25,
    reason: hasClawback
      ? 'Clawback address is set – issuer can seize tokens'
      : 'No clawback address',
    pass: !hasClawback,
  };
}
