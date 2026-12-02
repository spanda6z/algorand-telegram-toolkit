import type { RuleResult } from '../types.js';

/**
 * Freeze address set → bad.
 * Empty freeze address is the healthy case.
 */
export function checkFreezeAddress(freeze: string | null | undefined): RuleResult {
  const hasFreeze = Boolean(freeze && freeze !== '' && freeze !== 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ');
  return {
    rule: 'freeze_address',
    score: hasFreeze ? 0 : 100,
    weight: 20,
    reason: hasFreeze
      ? 'Freeze address is set – issuer can freeze holdings'
      : 'No freeze address',
    pass: !hasFreeze,
  };
}
