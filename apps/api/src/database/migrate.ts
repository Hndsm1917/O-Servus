import type { Kysely } from 'kysely';
import type { DB } from './db.generated.js';
import { NO_MIGRATIONS, type MigrationResultSet, Migrator } from 'kysely/migration';
import { migrationProvider } from './migrations/index.js';

export function createMigrator(db: Kysely<DB>): Migrator {
  // Migrations are written against Kysely<unknown>; `never` is assignable to the Migrator's Kysely<any>.
  return new Migrator({ db: db as never, provider: migrationProvider });
}

function assertOk({ error, results }: MigrationResultSet): string[] {
  const applied = (results ?? []).map((r) => `${r.direction} ${r.migrationName}: ${r.status}`);
  if (error) {
    throw new Error(`Migration failed (${applied.join('; ')})`, { cause: error });
  }
  return applied;
}

export async function migrateToLatest(db: Kysely<DB>): Promise<string[]> {
  return assertOk(await createMigrator(db).migrateToLatest());
}

export async function migrateDownOne(db: Kysely<DB>): Promise<string[]> {
  return assertOk(await createMigrator(db).migrateDown());
}

/** Dev/test only: rolls every migration back. */
export async function migrateToZero(db: Kysely<DB>): Promise<string[]> {
  const migrator = createMigrator(db);
  const applied: string[] = [];
  applied.push(...assertOk(await migrator.migrateTo(NO_MIGRATIONS)));
  return applied;
}
