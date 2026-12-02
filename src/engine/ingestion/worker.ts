import { pool } from '../../db/client.js';
import { logger } from '../../lib/logger.js';
import { getLatestRound, searchTransactions } from './indexer.js';
import { tryDecodeSwap } from './swapDecoder.js';

const BATCH_SIZE = 50; // rounds per poll when catching up
const POLL_INTERVAL_MS = 2_500;

async function getLastProcessedRound(): Promise<number> {
  const { rows } = await pool.query(
    `SELECT value FROM ingestion_state WHERE key = 'last_processed_round'`
  );
  return parseInt(rows[0]?.value ?? '0', 10);
}

async function setLastProcessedRound(round: number): Promise<void> {
  await pool.query(
    `INSERT INTO ingestion_state (key, value, updated_at)
     VALUES ('last_processed_round', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
    [String(round)]
  );
}

async function processRoundRange(fromRound: number, toRound: number): Promise<number> {
  let nextToken: string | undefined;
  let swapsFound = 0;

  do {
    const res = await searchTransactions({
      'min-round': fromRound,
      'max-round': toRound,
      limit: 1000,
      ...(nextToken ? { next: nextToken } : {}),
    });

    for (const tx of res.transactions) {
      const decoded = tryDecodeSwap(tx);
      if (!decoded) continue;

      // Upsert swap (dedupe by txid)
      await pool.query(
        `INSERT INTO swaps (txid, round, timestamp, asset_in_id, asset_out_id, amount_in, amount_out, sender, dex, raw)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (txid) DO NOTHING`,
        [
          decoded.txid,
          decoded.round,
          decoded.timestamp,
          decoded.assetInId,
          decoded.assetOutId,
          decoded.amountIn,
          decoded.amountOut,
          decoded.sender,
          decoded.dex,
          JSON.stringify(decoded.raw),
        ]
      );
      swapsFound++;
    }

    nextToken = res['next-token'];
  } while (nextToken);

  return swapsFound;
}

export async function runIngestionLoop(signal: AbortSignal): Promise<void> {
  logger.info('Ingestion worker started');

  while (!signal.aborted) {
    try {
      const latest = await getLatestRound();
      let last = await getLastProcessedRound();

      if (last === 0) {
        // First run: start from recent history so we don't backfill the whole chain
        last = Math.max(0, latest - 100);
        await setLastProcessedRound(last);
        logger.info({ last }, 'Initialized last_processed_round');
      }

      if (last >= latest) {
        // Caught up – short sleep
        await sleep(POLL_INTERVAL_MS);
        continue;
      }

      const target = Math.min(last + BATCH_SIZE, latest);
      logger.info({ from: last + 1, to: target, latest }, 'Processing rounds');

      const found = await processRoundRange(last + 1, target);
      await setLastProcessedRound(target);

      logger.info({ from: last + 1, to: target, swaps: found }, 'Batch done');
    } catch (err) {
      logger.error({ err }, 'Ingestion loop error – will retry');
      await sleep(5_000);
    }
  }

  logger.info('Ingestion worker stopped');
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
