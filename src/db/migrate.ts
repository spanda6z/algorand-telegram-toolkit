import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { pool } from './client.js';
import { logger } from '../lib/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const sql = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  logger.info('Running migrations...');
  await pool.query(sql);
  logger.info('Migrations complete');
  await pool.end();
}

migrate().catch((err) => {
  logger.error(err, 'Migration failed');
  process.exit(1);
});
