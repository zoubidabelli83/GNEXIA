import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _gnexiaPostgresPool: Pool | undefined;
}

function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseSslConfig(raw: string | undefined): { rejectUnauthorized: boolean } | undefined {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'require') {
    return { rejectUnauthorized: true };
  }
  if (normalized === 'no-verify') {
    return { rejectUnauthorized: false };
  }
  return undefined;
}

export const createPool = () => {
  if (!global._gnexiaPostgresPool) {
    const port = parsePositiveInt(process.env['SQL_PORT']);
    const max = parsePositiveInt(process.env['SQL_POOL_MAX']) ?? 10;
    const ssl = parseSslConfig(process.env['SQL_SSL']);

    global._gnexiaPostgresPool = new Pool({
      host: process.env['SQL_HOST'],
      ...(port ? { port } : {}),
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      ...(ssl ? { ssl } : {}),
      max,
      connectionTimeoutMillis: 15000,
    });

    global._gnexiaPostgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL pool client:', err);
    });
  }
  return global._gnexiaPostgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
