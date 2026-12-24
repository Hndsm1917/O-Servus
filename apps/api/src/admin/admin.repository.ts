import { Inject, Injectable } from '@nestjs/common';
import type { ContentRelease, LexemeDraft, LexiconResponse, Unit } from '@o-servus/shared';
import { sql, type Transaction } from 'kysely';
import { EDITED_KEY, isEdited, lockContent } from '../database/content-lock.js';
import type { Database } from '../database/create-db.js';
import { DATABASE } from '../database/database.module.js';
import type { DB } from '../database/db.generated.js';
import { readSnapshot } from '../database/snapshot.js';

export type Trx = Transaction<DB>;

export interface StoredDraft {
  id: string;
  content: LexemeDraft;
}

/** SQL of the admin. The transaction comes from `read` or `change`, one per request. */
@Injectable()
export class AdminRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  read<T>(work: (trx: Trx) => Promise<T>): Promise<T> {
    return readSnapshot(this.db, work);
  }

  /** Changes run one after another and tell the seed that the database is now the source. */
  change<T>(work: (trx: Trx) => Promise<T>): Promise<T> {
    return this.db.transaction().execute(async (trx) => {
      await lockContent(trx);
      const result = await work(trx);
      await trx
        .insertInto('content_meta')
        .values({ key: EDITED_KEY, value: new Date().toISOString() })
        .onConflict((oc) => oc.column('key').doUpdateSet((eb) => ({ value: eb.ref('excluded.value') })))
        .execute();
      return result;
    });
  }

  isEdited(trx: Trx): Promise<boolean> {
    return isEdited(trx);
  }

  /** How often each word was changed here; words nobody touched are not in it. */
  async findVersions(trx: Trx): Promise<Map<string, number>> {
    const rows = await trx.selectFrom('lexeme_versions').select(['lexeme_id', 'version']).execute();
    return new Map(rows.map((row) => [row.lexeme_id, row.version]));
  }

  /** Part of every change of a word. Rows are never deleted, so no number comes back. */
  async raiseVersion(trx: Trx, id: string): Promise<void> {
    await trx
      .insertInto('lexeme_versions')
      .values({ lexeme_id: id, version: 1 })
      .onConflict((oc) =>
        oc.column('lexeme_id').doUpdateSet((eb) => ({ version: eb('lexeme_versions.version', '+', 1) })),
      )
      .execute();
  }

  async findDrafts(trx: Trx): Promise<StoredDraft[]> {
    const rows = await trx
      .selectFrom('lexeme_drafts')
      .select(['lexeme_id', 'content'])
      .orderBy('created_at')
      .orderBy('lexeme_id')
      .execute();
    // Every draft was checked by draftSchema on its way in.
    return rows.map((row) => ({ id: row.lexeme_id, content: row.content as unknown as LexemeDraft }));
  }

  async saveDraft(trx: Trx, id: string, content: LexemeDraft): Promise<void> {
    await trx
      .insertInto('lexeme_drafts')
      .values({ lexeme_id: id, content: JSON.stringify(content) })
      .onConflict((oc) =>
        oc
          .column('lexeme_id')
          .doUpdateSet((eb) => ({ content: eb.ref('excluded.content'), updated_at: sql<Date>`now()` })),
      )
      .execute();
  }

  async deleteDraft(trx: Trx, id: string): Promise<void> {
    await trx.deleteFrom('lexeme_drafts').where('lexeme_id', '=', id).execute();
  }

  /** The place of a word in the lexicon; a new one goes to the end. */
  async findPosition(trx: Trx, id: string): Promise<number> {
    const own = await trx.selectFrom('lexemes').select('position').where('id', '=', id).executeTakeFirst();
    if (own) return own.position;
    const last = await trx.selectFrom('lexemes').select((eb) => eb.fn.max('position').as('position')).executeTakeFirst();
    return (last?.position ?? -1) + 1;
  }

  /** Example ids are unique across all words. */
  async hasForeignExample(trx: Trx, lexemeId: string, exampleIds: string[]): Promise<boolean> {
    if (exampleIds.length === 0) return false;
    const row = await trx
      .selectFrom('lexeme_examples')
      .select('id')
      .where('id', 'in', exampleIds)
      .where('lexeme_id', '!=', lexemeId)
      .executeTakeFirst();
    return row !== undefined;
  }

  async findReleases(trx: Trx): Promise<ContentRelease[]> {
    const rows = await trx
      .selectFrom('content_releases')
      .select([
        'id',
        'note',
        'created_at',
        'is_current',
        sql<number>`json_array_length(lexicon -> 'lexemes')`.as('lexemes'),
        sql<number>`json_array_length(units)`.as('units'),
      ])
      .orderBy('id', 'desc')
      .execute();
    return rows.map((row) => ({
      id: row.id,
      note: row.note,
      createdAt: row.created_at.toISOString(),
      current: row.is_current,
      lexemes: row.lexemes,
      units: row.units,
    }));
  }

  async insertRelease(trx: Trx, note: string, lexicon: LexiconResponse, units: Unit[]): Promise<void> {
    await trx.updateTable('content_releases').set({ is_current: false }).where('is_current', '=', true).execute();
    await trx
      .insertInto('content_releases')
      .values({ note, lexicon: JSON.stringify(lexicon), units: JSON.stringify(units), is_current: true })
      .execute();
  }
}
