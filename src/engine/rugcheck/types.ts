export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface RuleResult {
  rule: string;
  score: number; // 0–100, higher is better
  weight: number;
  reason: string;
  pass: boolean;
}

export interface RugCheckReport {
  assetId: number;
  grade: Grade;
  score: number;
  reasons: string[];
  details: RuleResult[];
  checkedAt: Date;
}
