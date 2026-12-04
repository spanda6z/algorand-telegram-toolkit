import type { Grade, RugCheckReport, RuleResult } from './types.js';
import { checkFreezeAddress } from './rules/freeze.js';
import { checkClawbackAddress } from './rules/clawback.js';
import { checkManagerAddress } from './rules/manager.js';
import { checkReserveAddress } from './rules/reserve.js';

export * from './types.js';
export {
  checkFreezeAddress,
  checkClawbackAddress,
  checkManagerAddress,
  checkReserveAddress,
};

function gradeFromScore(score: number): Grade {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 55) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

/**
 * Phase 2: freeze, clawback, manager, reserve.
 * Holders / liquidity / LP / creator history / copycat come in later phases.
 */
export function runRugCheck(params: {
  assetId: number;
  freeze?: string | null;
  clawback?: string | null;
  manager?: string | null;
  reserve?: string | null;
  creator?: string | null;
}): RugCheckReport {
  const results: RuleResult[] = [
    checkFreezeAddress(params.freeze),
    checkClawbackAddress(params.clawback),
    checkManagerAddress(params.manager),
    checkReserveAddress(params.reserve),
  ];

  const totalWeight = results.reduce((s, r) => s + r.weight, 0);
  const weighted = results.reduce((s, r) => s + r.score * r.weight, 0);
  const score = totalWeight > 0 ? Math.round(weighted / totalWeight) : 0;

  return {
    assetId: params.assetId,
    grade: gradeFromScore(score),
    score,
    reasons: results.filter((r) => !r.pass).map((r) => r.reason),
    details: results,
    checkedAt: new Date(),
  };
}
