import { runIngestionLoop } from '../engine/ingestion/worker.js';
import { logger } from '../lib/logger.js';
import { pool } from '../db/client.js';

const ac = new AbortController();

process.on('SIGINT', () => {
  logger.info('SIGINT received');
  ac.abort();
});
process.on('SIGTERM', () => {
  logger.info('SIGTERM received');
  ac.abort();
});

async function main() {
  try {
    await runIngestionLoop(ac.signal);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

main().catch((err) => {
  logger.error(err, 'Fatal ingestion error');
  process.exit(1);
});
