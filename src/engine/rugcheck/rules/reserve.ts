import type { RuleResult } from '../types.js';

const ZERO = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ';

/**
 * Reserve address still set → mild risk.
 */
export function checkReserveAddress(reserve: string | null | undefined): RuleResult {
  const has = Boolean(reserve && reserve !== '' && reserve !== ZERO);
  return {
    rule: 'reserve_address',
    score: has ? 60 : 100,
    weight: 5,
    reason: has
      ? 'Reserve address is set'
      : 'No reserve address',
    pass: !has,
  };
}
