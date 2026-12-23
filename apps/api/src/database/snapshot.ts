import type { Transaction } from 'kysely';
import type { Database } from './create-db.js';
import type { DB } from './db.generated.js';

/**
 * Runs `read` in one read-only REPEATABLE READ transaction so a concurrent
 * seed cannot produce a response that mixes old and new content.
 */
export function readSnapshot<T>(db: Database, read: (trx: Transaction<DB>) => Promise<T>): Promise<T> {
  return db
    .transaction()
    .setIsolationLevel('repeatable read')
    .setAccessMode('read only')
    .execute(read);
}

/** The seed writes content_meta last; its presence means content has been loaded. */
export async function isContentLoaded(trx: Transaction<DB>): Promise<boolean> {
  const row = await trx
    .selectFrom('content_meta')
    .select('key')
    .where('key', '=', 'lexicon.locale')
    .executeTakeFirst();
  return row !== undefined;
}
