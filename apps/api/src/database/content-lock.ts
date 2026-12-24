import { sql, type Transaction } from 'kysely';
import type { Database } from './create-db.js';
import type { DB } from './db.generated.js';

/** Any number, as long as the seed and the admin use the same one. */
const CONTENT_LOCK = 20261224;

/** Set by the first change in the admin and kept: from then on the database is the source. */
export const EDITED_KEY = 'content.editedAt';

/** Lets the seed and the changes of the admin run only one after another. */
export async function lockContent(trx: Transaction<DB>): Promise<void> {
  await sql`select pg_advisory_xact_lock(${CONTENT_LOCK})`.execute(trx);
}

/** Every change in the admin leaves the mark, whatever became of its draft. */
export async function isEdited(db: Database | Transaction<DB>): Promise<boolean> {
  const row = await db.selectFrom('content_meta').select('key').where('key', '=', EDITED_KEY).executeTakeFirst();
  return row !== undefined;
}
