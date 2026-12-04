import { env } from '../../config/index.js';
import { withRetry } from '../../lib/retry.js';
import { logger } from '../../lib/logger.js';

export interface AssetPrice {
  assetId: number;
  priceAlgo: number;
  confidence: number;
  totalLockup?: number;
}

export interface AssetMeta {
  assetId: number;
  name?: string;
  unitName?: string;
  decimals?: number;
  total?: string;
  creator?: string;
  manager?: string;
  reserve?: string;
  freeze?: string;
  clawback?: string;
  url?: string;
}

async function vestigeFetch<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(path, env.VESTIGE_API_URL);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
  }

  return withRetry(
    async () => {
      const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Vestige ${res.status}: ${body}`);
      }
      return res.json() as Promise<T>;
    },
    { label: `vestige ${path}`, maxAttempts: 4 }
  );
}

/** Price in ALGO (denominating_asset_id = 0). */
export async function getAssetPrices(assetIds: number[]): Promise<Map<number, AssetPrice>> {
  if (assetIds.length === 0) return new Map();

  const ids = assetIds.join(',');
  const data = await vestigeFetch<any[]>('/assets/price', {
    asset_ids: ids,
    denominating_asset_id: '0',
  });

  const map = new Map<number, AssetPrice>();
  for (const row of data ?? []) {
    map.set(Number(row.asset_id), {
      assetId: Number(row.asset_id),
      priceAlgo: Number(row.price) || 0,
      confidence: Number(row.confidence) || 0,
      totalLockup: row.total_lockup != null ? Number(row.total_lockup) : undefined,
    });
  }
  return map;
}

export async function getAssetMetas(assetIds: number[]): Promise<Map<number, AssetMeta>> {
  if (assetIds.length === 0) return new Map();

  const ids = assetIds.join(',');
  const data = await vestigeFetch<any[]>('/assets', { asset_ids: ids });

  const map = new Map<number, AssetMeta>();
  for (const row of data ?? []) {
    map.set(Number(row.asset_id ?? row.id), {
      assetId: Number(row.asset_id ?? row.id),
      name: row.name,
      unitName: row.unit_name ?? row.ticker,
      decimals: row.decimals,
      total: row.total != null ? String(row.total) : undefined,
      creator: row.creator,
      manager: row.manager,
      reserve: row.reserve,
      freeze: row.freeze,
      clawback: row.clawback,
      url: row.url,
    });
  }
  return map;
}

logger.debug({ url: env.VESTIGE_API_URL }, 'Vestige client ready');
