import { env } from '../../config/index.js';
import { withRetry } from '../../lib/retry.js';
import { logger } from '../../lib/logger.js';

const headers: Record<string, string> = {
  Accept: 'application/json',
};

if (env.ALGORAND_INDEXER_TOKEN) {
  headers['X-Indexer-API-Token'] = env.ALGORAND_INDEXER_TOKEN;
}

async function indexerFetch<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const url = new URL(path, env.ALGORAND_INDEXER_URL);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, String(v));
    }
  }

  return withRetry(
    async () => {
      const res = await fetch(url.toString(), { headers });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Indexer ${res.status}: ${body}`);
      }
      return res.json() as Promise<T>;
    },
    { label: `indexer ${path}`, maxAttempts: 5 }
  );
}

export interface IndexerHealth {
  'data-node'?: boolean;
  'db-available'?: boolean;
  'is-migrating'?: boolean;
  message?: string;
  round?: number;
  version?: string;
}

export async function getIndexerHealth(): Promise<IndexerHealth> {
  return indexerFetch<IndexerHealth>('/health');
}

export interface Transaction {
  id: string;
  'confirmed-round'?: number;
  'round-time'?: number;
  sender?: string;
  'tx-type'?: string;
  'application-transaction'?: any;
  'asset-transfer-transaction'?: any;
  'payment-transaction'?: any;
  'inner-txns'?: Transaction[];
  note?: string;
  [key: string]: any;
}

export interface TransactionsResponse {
  'current-round': number;
  'next-token'?: string;
  transactions: Transaction[];
}

export async function searchTransactions(params: {
  'min-round'?: number;
  'max-round'?: number;
  limit?: number;
  'next'?: string;
  'tx-type'?: string;
  address?: string;
  'application-id'?: number;
}): Promise<TransactionsResponse> {
  return indexerFetch<TransactionsResponse>('/v2/transactions', params as any);
}

export async function lookupTransaction(txid: string): Promise<{ transaction: Transaction }> {
  return indexerFetch(`/v2/transactions/${txid}`);
}

export async function lookupAsset(assetId: number | string): Promise<any> {
  return indexerFetch(`/v2/assets/${assetId}`);
}

export async function getLatestRound(): Promise<number> {
  const health = await getIndexerHealth();
  if (typeof health.round === 'number') return health.round;
  // fallback
  const txns = await searchTransactions({ limit: 1 });
  return txns['current-round'];
}

logger.debug({ url: env.ALGORAND_INDEXER_URL }, 'Indexer client ready');
