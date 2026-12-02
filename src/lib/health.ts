import { env } from '../config/index.js';
import { logger } from './logger.js';
import { pool } from '../db/client.js';
import Redis from 'ioredis';

async function checkDb(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

async function checkRedis(): Promise<boolean> {
  const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: true });
  try {
    await redis.connect();
    const pong = await redis.ping();
    await redis.quit();
    return pong === 'PONG';
  } catch {
    return false;
  }
}

async function checkIndexer(): Promise<boolean> {
  try {
    const res = await fetch(`${env.ALGORAND_INDEXER_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const [db, redis, indexer] = await Promise.all([
    checkDb(),
    checkRedis(),
    checkIndexer(),
  ]);

  const status = {
    database: db ? 'ok' : 'fail',
    redis: redis ? 'ok' : 'fail',
    indexer: indexer ? 'ok' : 'fail',
    overall: db && redis && indexer ? 'healthy' : 'degraded',
  };

  logger.info(status, 'Health check');
  console.log(JSON.stringify(status, null, 2));

  process.exit(status.overall === 'healthy' ? 0 : 1);
}

main();
