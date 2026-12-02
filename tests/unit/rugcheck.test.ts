import { describe, it, expect } from 'vitest';
import { checkFreezeAddress } from '../../src/engine/rugcheck/rules/freeze.js';
import { checkClawbackAddress } from '../../src/engine/rugcheck/rules/clawback.js';
import { runRugCheck } from '../../src/engine/rugcheck/index.js';

describe('rug-check freeze rule', () => {
  it('passes when freeze is empty', () => {
    const r = checkFreezeAddress('');
    expect(r.pass).toBe(true);
    expect(r.score).toBe(100);
  });

  it('fails when freeze is set', () => {
    const r = checkFreezeAddress('SOMEADDRESS123');
    expect(r.pass).toBe(false);
    expect(r.score).toBe(0);
  });
});

describe('rug-check clawback rule', () => {
  it('passes when clawback is empty', () => {
    const r = checkClawbackAddress(null);
    expect(r.pass).toBe(true);
  });

  it('fails when clawback is set', () => {
    const r = checkClawbackAddress('CLAWBACKADDR');
    expect(r.pass).toBe(false);
  });
});

describe('runRugCheck', () => {
  it('grades clean asset as A', () => {
    const report = runRugCheck({ assetId: 123, freeze: '', clawback: '' });
    expect(report.grade).toBe('A');
    expect(report.reasons).toHaveLength(0);
  });

  it('grades asset with freeze+clawback as F', () => {
    const report = runRugCheck({
      assetId: 456,
      freeze: 'F',
      clawback: 'C',
    });
    expect(report.grade).toBe('F');
    expect(report.reasons.length).toBeGreaterThan(0);
  });
});
