import type { RuleResult } from '../types.js';

const ZERO = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ';

/**
 * Manager address still set → moderate risk (can change other addresses).
 */
export function checkManagerAddress(manager: string | null | undefined): RuleResult {
  const has = Boolean(manager && manager !== '' && manager !== ZERO);
  return {
    rule: 'manager_address',
    score: has ? 40 : 100,
    weight: 10,
    reason: has
      ? 'Manager address is active – can change freeze/clawback/reserve'
      : 'No manager address',
    pass: !has,
  };
}
