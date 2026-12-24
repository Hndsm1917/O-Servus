import { Logger } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { DB } from './db.generated.js';

export type Database = Kysely<DB>;

/** Standalone connection for scripts; the Nest app uses DatabaseModule instead. */
export function createDb(databaseUrl: string, connectionTimeoutMs = 5000): Database {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 5,
    // Fail fast instead of queueing forever when Postgres is unreachable.
    connectionTimeoutMillis: connectionTimeoutMs,
  });
  // A restart of Postgres closes the idle connections. Without a listener that
  // error ends the process; the pool itself just opens a new one next time.
  pool.on('error', (error) => new Logger('Database').warn(`Idle connection lost: ${error.message}`));
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
}
