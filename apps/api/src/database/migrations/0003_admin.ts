import { type Kysely, sql } from 'kysely';

/** Working tables of the admin, docs/admin-design.md section 5. The word tables stay as they are. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('lexeme_drafts')
    // No foreign key: a new word has a draft before it has a row in lexemes.
    .addColumn('lexeme_id', 'text', (col) => col.primaryKey())
    // The whole word, possibly incomplete, which the word tables would not accept.
    .addColumn('content', 'jsonb', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addCheckConstraint('lexeme_drafts_content_object', sql`jsonb_typeof(content) = 'object'`)
    .execute();

  await db.schema
    .createTable('lexeme_versions')
    // Its own table: the number has to outlive the draft. If it started over with
    // the next draft, an old tab could overwrite newer work unnoticed.
    .addColumn('lexeme_id', 'text', (col) => col.primaryKey())
    .addColumn('version', 'integer', (col) => col.notNull())
    .execute();

  await db.schema
    .createTable('content_releases')
    .addColumn('id', 'integer', (col) => col.primaryKey().generatedAlwaysAsIdentity())
    .addColumn('note', 'text', (col) => col.notNull().defaultTo(''))
    // json, not jsonb: a snapshot is only stored and returned, and json keeps the
    // order of the keys, so the exported files give a readable git diff.
    .addColumn('lexicon', 'json', (col) => col.notNull())
    .addColumn('units', 'json', (col) => col.notNull())
    .addColumn('is_current', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .execute();
  await sql`create unique index content_releases_current_idx on content_releases (is_current) where is_current`.execute(
    db,
  );
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('content_releases').execute();
  await db.schema.dropTable('lexeme_versions').execute();
  await db.schema.dropTable('lexeme_drafts').execute();
}
