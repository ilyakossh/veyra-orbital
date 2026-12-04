import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pino } from 'pino';
import { z } from 'zod';
import { createApp } from './app.js';
import { connect } from './db/client.js';
import { seedMissions } from './db/seed.js';

const env = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(3001),
    DATABASE_URL: z.string().url().optional(),
    CORS_ORIGIN: z.string().url().optional(),
    LOG_LEVEL: z.string().default('info'),
    /** PGlite location when DATABASE_URL is unset, e.g. memory:// for throwaway E2E runs. */
    PGLITE_DIR: z.string().optional(),
  })
  .parse(process.env);

const logger = pino({
  level: env.LOG_LEVEL,
  redact: ['req.headers.cookie', 'req.headers.authorization'],
  transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
});

const here = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(here, '../../web/dist');

if (env.NODE_ENV === 'production' && !env.DATABASE_URL) {
  logger.warn('DATABASE_URL is not set: using embedded PGlite on local disk. Data will not survive a redeploy.');
}

const handle = await connect({ databaseUrl: env.DATABASE_URL, pgliteDir: env.PGLITE_DIR });
await seedMissions(handle.db);
logger.info({ driver: handle.driver }, 'database ready');

const app = createApp({
  db: handle.db,
  logger,
  staticDir: env.NODE_ENV === 'production' ? staticDir : undefined,
  corsOrigin: env.CORS_ORIGIN,
});

const server = app.listen(env.PORT, () => logger.info(`api listening on :${env.PORT}`));

async function shutdown(signal: string) {
  logger.info({ signal }, 'shutting down');
  server.close();
  await handle.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
