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

export interface Edits {
  drafts: number;
  releases: number;
}

/** What the admin has left in the database; null when nobody has worked there. */
export async function countEdits(db: Database | Transaction<DB>): Promise<Edits | null> {
  const row = await db
    .selectNoFrom((eb) => [
      eb.selectFrom('content_meta').select(eb.fn.countAll<string>().as('n')).where('key', '=', EDITED_KEY).as('marker'),
      eb.selectFrom('lexeme_drafts').select(eb.fn.countAll<string>().as('n')).as('drafts'),
      eb.selectFrom('content_releases').select(eb.fn.countAll<string>().as('n')).as('releases'),
    ])
    .executeTakeFirstOrThrow();
  const edits = { drafts: Number(row.drafts), releases: Number(row.releases) };
  return Number(row.marker) + edits.drafts + edits.releases > 0 ? edits : null;
}
