import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { DB } from './db.generated.js';

export type Database = Kysely<DB>;

/** Standalone connection for scripts; the Nest app uses DatabaseModule instead. */
export function createDb(databaseUrl: string, connectionTimeoutMs = 5000): Database {
  return new Kysely<DB>({
    dialect: new PostgresDialect({ pool: new pg.Pool({
        connectionString: databaseUrl,
        max: 5,
        // Fail fast instead of queueing forever when Postgres is unreachable.
        connectionTimeoutMillis: connectionTimeoutMs,
      }) }),
  });
}
