import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

loadEnv();

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.string().default('info'),
  DATABASE_URL: z.string().url().or(z.string().startsWith('postgresql://')),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  ALGORAND_INDEXER_URL: z.string().url().default('https://mainnet-idx.algonode.cloud'),
  ALGORAND_INDEXER_TOKEN: z.string().optional().default(''),
  ALGORAND_ALGOD_URL: z.string().url().optional(),
  ALGORAND_ALGOD_TOKEN: z.string().optional().default(''),
  VESTIGE_API_URL: z.string().url().default('https://vestleg.api.nodely.io'),
  TELEGRAM_BOT_TOKEN_SCANNER: z.string().optional().default(''),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof schema>;
