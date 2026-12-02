/**
 * Swap decoding for Tinyman v1/v2 and Pact.
 * Phase 1: detect known application IDs and extract basic swap shape.
 * Full decoding against historical txs comes in integration tests.
 */

import type { Transaction } from './indexer.js';

// Known Tinyman application IDs (mainnet)
export const TINYMAN_V1_APP = 552635992;
export const TINYMAN_V2_APP = 1002541853;

// Pact has multiple routers; we will expand the set later
export const PACT_ROUTER_APPS = new Set<number>([
  // placeholder – real IDs will be filled from known deployments
]);

export type Dex = 'tinyman' | 'pact' | 'unknown';

export interface DecodedSwap {
  txid: string;
  round: number;
  timestamp: Date;
  sender: string;
  dex: Dex;
  assetInId: number | null;
  assetOutId: number | null;
  amountIn: string | null;
  amountOut: string | null;
  poolAppId: number | null;
  raw: Transaction;
}

function getAppId(tx: Transaction): number | null {
  const app = tx['application-transaction'];
  if (!app) return null;
  return app['application-id'] ?? null;
}

function isTinyman(tx: Transaction): boolean {
  const appId = getAppId(tx);
  if (appId === TINYMAN_V1_APP || appId === TINYMAN_V2_APP) return true;
  // also check inner txns
  for (const inner of tx['inner-txns'] ?? []) {
    if (isTinyman(inner)) return true;
  }
  return false;
}

function isPact(tx: Transaction): boolean {
  const appId = getAppId(tx);
  if (appId && PACT_ROUTER_APPS.has(appId)) return true;
  for (const inner of tx['inner-txns'] ?? []) {
    if (isPact(inner)) return true;
  }
  return false;
}

/**
 * Very lightweight heuristic decoder.
 * Real production decoder will parse application args + inner asset transfers.
 */
export function tryDecodeSwap(tx: Transaction): DecodedSwap | null {
  if (!tx.id || !tx['confirmed-round']) return null;

  let dex: Dex = 'unknown';
  if (isTinyman(tx)) dex = 'tinyman';
  else if (isPact(tx)) dex = 'pact';
  else return null; // not a known DEX swap yet

  // Extract first asset transfer that looks like a swap leg (simplified)
  let assetInId: number | null = null;
  let assetOutId: number | null = null;
  let amountIn: string | null = null;
  let amountOut: string | null = null;

  const transfers: any[] = [];
  function collectTransfers(t: Transaction) {
    if (t['asset-transfer-transaction']) {
      transfers.push(t['asset-transfer-transaction']);
    }
    for (const inner of t['inner-txns'] ?? []) {
      collectTransfers(inner);
    }
  }
  collectTransfers(tx);

  if (transfers.length >= 1) {
    const first = transfers[0];
    assetInId = first['asset-id'] ?? null;
    amountIn = first.amount != null ? String(first.amount) : null;
  }
  if (transfers.length >= 2) {
    const second = transfers[1];
    assetOutId = second['asset-id'] ?? null;
    amountOut = second.amount != null ? String(second.amount) : null;
  }

  return {
    txid: tx.id,
    round: tx['confirmed-round']!,
    timestamp: new Date((tx['round-time'] ?? 0) * 1000),
    sender: tx.sender ?? '',
    dex,
    assetInId,
    assetOutId,
    amountIn,
    amountOut,
    poolAppId: getAppId(tx),
    raw: tx,
  };
}
