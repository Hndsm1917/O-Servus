import type { LexiconResponse, Unit } from '@o-servus/shared';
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

/**
 * What the admin published last. Learners see this and never the word tables,
 * where words wait for the next release. null: nobody has worked in the
 * admin yet, so the seeded tables are the content.
 */
export async function currentLexicon(trx: Transaction<DB>): Promise<LexiconResponse | null> {
  const row = await trx.selectFrom('content_releases').select('lexicon').where('is_current', '=', true).executeTakeFirst();
  // Written only by the admin from a typed response, so the shape is trusted.
  return (row?.lexicon as unknown as LexiconResponse | undefined) ?? null;
}

export async function currentUnits(trx: Transaction<DB>): Promise<Unit[] | null> {
  const row = await trx.selectFrom('content_releases').select('units').where('is_current', '=', true).executeTakeFirst();
  return (row?.units as unknown as Unit[] | undefined) ?? null;
}
