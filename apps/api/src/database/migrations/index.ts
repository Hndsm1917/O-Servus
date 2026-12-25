import type { Migration, MigrationProvider } from 'kysely/migration';
import * as m0001 from './0001_units_and_exercises.js';
import * as m0002 from './0002_lexicon.js';
import * as m0003 from './0003_admin.js';

/**
 * Explicit list instead of scanning the directory: it works the same from
 * src/ (tests) and dist/ (production), and a forgotten file is a compile error.
 */
export const migrations: Record<string, Migration> = {
  '0001_units_and_exercises': m0001,
  '0002_lexicon': m0002,
  '0003_admin': m0003,
};

export const migrationProvider: MigrationProvider = {
  getMigrations: () => Promise.resolve(migrations),
};
