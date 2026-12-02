import type { Grade, RugCheckReport, RuleResult } from './types.js';
import { checkFreezeAddress } from './rules/freeze.js';
import { checkClawbackAddress } from './rules/clawback.js';

export * from './types.js';
export { checkFreezeAddress, checkClawbackAddress };

function gradeFromScore(score: number): Grade {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 55) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

/**
 * Phase 1 stub: only freeze + clawback rules are live.
 * Full suite (holders, liquidity, LP ownership, creator history, copycat) lands later.
 */
export function runRugCheck(params: {
  assetId: number;
  freeze?: string | null;
  clawback?: string | null;
}): RugCheckReport {
  const results: RuleResult[] = [
    checkFreezeAddress(params.freeze),
    checkClawbackAddress(params.clawback),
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
