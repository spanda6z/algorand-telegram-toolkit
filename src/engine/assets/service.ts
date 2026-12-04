import { pool } from '../../db/client.js';
import { lookupAsset } from '../ingestion/indexer.js';
import { getAssetMetas, getAssetPrices } from '../prices/vestige.js';
import { runRugCheck } from '../rugcheck/index.js';
import type { RugCheckReport } from '../rugcheck/types.js';
import { logger } from '../../lib/logger.js';

export interface AssetSnapshot {
  assetId: number;
  name: string;
  unitName: string;
  decimals: number;
  total: string;
  creator: string;
  manager: string | null;
  reserve: string | null;
  freeze: string | null;
  clawback: string | null;
  priceAlgo: number;
  marketCapAlgo: number | null;
  liquidityAlgo: number | null;
  confidence: number;
  grade: string;
  reasons: string[];
  rug: RugCheckReport;
  explorerUrl: string;
  chartUrl: string;
  swapUrl: string;
}

const ZERO_ADDR = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ';

function cleanAddr(a: string | null | undefined): string | null {
  if (!a || a === '' || a === ZERO_ADDR) return null;
  return a;
}

/** Resolve ASA by ID. Uses Vestige + Indexer, caches in DB. */
export async function getAssetSnapshot(assetId: number): Promise<AssetSnapshot | null> {
  if (!Number.isFinite(assetId) || assetId < 0) return null;

  // Parallel fetch
  const [metaMap, priceMap, idx] = await Promise.all([
    getAssetMetas([assetId]).catch((e) => {
      logger.warn({ err: e, assetId }, 'Vestige meta failed');
      return new Map();
    }),
    getAssetPrices([assetId]).catch((e) => {
      logger.warn({ err: e, assetId }, 'Vestige price failed');
      return new Map();
    }),
    lookupAsset(assetId).catch((e) => {
      logger.warn({ err: e, assetId }, 'Indexer asset lookup failed');
      return null;
    }),
  ]);

  const meta = metaMap.get(assetId);
  const price = priceMap.get(assetId);
  const params = idx?.asset?.params ?? idx?.params ?? {};

  const name = meta?.name ?? params.name ?? `ASA ${assetId}`;
  const unitName = meta?.unitName ?? params['unit-name'] ?? '';
  const decimals = meta?.decimals ?? params.decimals ?? 0;
  const total = meta?.total ?? (params.total != null ? String(params.total) : '0');
  const creator = meta?.creator ?? params.creator ?? '';
  const manager = cleanAddr(meta?.manager ?? params.manager);
  const reserve = cleanAddr(meta?.reserve ?? params.reserve);
  const freeze = cleanAddr(meta?.freeze ?? params.freeze);
  const clawback = cleanAddr(meta?.clawback ?? params.clawback);

  const priceAlgo = price?.priceAlgo ?? 0;
  const confidence = price?.confidence ?? 0;
  const totalSupply = Number(total) / 10 ** decimals;
  const marketCapAlgo = priceAlgo > 0 && totalSupply > 0 ? priceAlgo * totalSupply : null;
  const liquidityAlgo = price?.totalLockup != null ? price.totalLockup * priceAlgo : null;

  // Persist lightweight cache
  try {
    await pool.query(
      `INSERT INTO assets (asset_id, name, unit_name, decimals, total, creator, manager, reserve, freeze, clawback, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
       ON CONFLICT (asset_id) DO UPDATE SET
         name=EXCLUDED.name, unit_name=EXCLUDED.unit_name, decimals=EXCLUDED.decimals,
         total=EXCLUDED.total, creator=EXCLUDED.creator, manager=EXCLUDED.manager,
         reserve=EXCLUDED.reserve, freeze=EXCLUDED.freeze, clawback=EXCLUDED.clawback,
         updated_at=NOW()`,
      [assetId, name, unitName, decimals, total, creator, manager, reserve, freeze, clawback]
    );
  } catch (e) {
    logger.warn({ err: e, assetId }, 'Failed to cache asset');
  }

  const rug = runRugCheck({
    assetId,
    freeze,
    clawback,
    manager,
    reserve,
    creator,
  });

  return {
    assetId,
    name,
    unitName,
    decimals,
    total,
    creator,
    manager,
    reserve,
    freeze,
    clawback,
    priceAlgo,
    marketCapAlgo,
    liquidityAlgo,
    confidence,
    grade: rug.grade,
    reasons: rug.reasons,
    rug,
    explorerUrl: `https://allo.info/asset/${assetId}`,
    chartUrl: `https://vestige.fi/asset/${assetId}`, // may redirect; fine for MVP
    swapUrl: `https://app.tinyman.org/#/swap?asset_in=0&asset_out=${assetId}`,
  };
}

/** Parse user input: pure number = ASA ID, otherwise treat as ticker (best-effort). */
export async function resolveAssetInput(input: string): Promise<number | null> {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  // Ticker search via Vestige list is heavy; for MVP return null and ask for ID.
  // Later: /assets/search or local index.
  return null;
}
