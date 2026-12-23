import { type Kysely, sql } from 'kysely';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'numeral',
  'particle',
  'interjection',
  'expression',
];

const inList = (values: string[]) => sql`in (${sql.join(values.map((v) => sql.lit(v)))})`;

/**
 * docs/lexicon-data-model.md section 2, content part only. Deviations: ids are
 * text (the content has Notion uuids and hand-written ids like "lex-0102"),
 * enums are CHECK constraints (cheaper to evolve than CREATE TYPE), and
 * owner_user_id waits for the users migration.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('lexemes')
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('kind', 'text', (col) => col.notNull())
    .addColumn('level', 'text', (col) => col.notNull())
    .addColumn('headword', 'text', (col) => col.notNull())
    .addColumn('part_of_speech', 'text')
    .addColumn('is_austrian', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('standard_variant', 'text')
    .addColumn('image_url', 'text')
    .addColumn('audio_url', 'text')
    // Order in the lexicon (file order); the API lists by this.
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addCheckConstraint('lexemes_kind_check', sql`kind ${inList(['word', 'phrase'])}`)
    .addCheckConstraint('lexemes_level_check', sql`level ${inList(LEVELS)}`)
    .addCheckConstraint(
      'lexemes_part_of_speech_check',
      sql`part_of_speech is null or part_of_speech ${inList(PARTS_OF_SPEECH)}`,
    )
    .execute();
  await db.schema.createIndex('lexemes_position_idx').on('lexemes').column('position').execute();
  await db.schema.createIndex('lexemes_level_idx').on('lexemes').column('level').execute();
  await sql`create unique index lexemes_headword_pos_idx on lexemes (headword, coalesce(part_of_speech, ''))`.execute(
    db,
  );

  await db.schema
    .createTable('lexeme_nouns')
    .addColumn('lexeme_id', 'text', (col) =>
      col.primaryKey().references('lexemes.id').onDelete('cascade'),
    )
    .addColumn('article', 'text', (col) => col.notNull())
    // NULL is meaningful: the noun has no plural (Wasser, Milch).
    .addColumn('plural', 'text')
    .addColumn('genitive', 'text')
    .addCheckConstraint('lexeme_nouns_article_check', sql`article ${inList(['der', 'die', 'das'])}`)
    .execute();

  await db.schema
    .createTable('lexeme_verbs')
    .addColumn('lexeme_id', 'text', (col) =>
      col.primaryKey().references('lexemes.id').onDelete('cascade'),
    )
    .addColumn('auxiliary', 'text', (col) => col.notNull())
    .addColumn('is_separable', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('is_irregular', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('present_ich', 'text', (col) => col.notNull())
    .addColumn('present_du', 'text', (col) => col.notNull())
    .addColumn('present_er', 'text', (col) => col.notNull())
    .addColumn('present_wir', 'text', (col) => col.notNull())
    .addColumn('present_ihr', 'text', (col) => col.notNull())
    .addColumn('present_sie', 'text', (col) => col.notNull())
    .addColumn('praeteritum', 'text', (col) => col.notNull())
    .addColumn('partizip_2', 'text', (col) => col.notNull())
    .addCheckConstraint('lexeme_verbs_auxiliary_check', sql`auxiliary ${inList(['haben', 'sein'])}`)
    .execute();

  await db.schema
    .createTable('lexeme_adjectives')
    .addColumn('lexeme_id', 'text', (col) =>
      col.primaryKey().references('lexemes.id').onDelete('cascade'),
    )
    .addColumn('comparative', 'text')
    .addColumn('superlative', 'text')
    .execute();

  await db.schema
    .createTable('lexeme_translations')
    .addColumn('lexeme_id', 'text', (col) => col.notNull().references('lexemes.id').onDelete('cascade'))
    .addColumn('locale', 'text', (col) => col.notNull())
    .addColumn('value', 'text', (col) => col.notNull())
    .addPrimaryKeyConstraint('lexeme_translations_pkey', ['lexeme_id', 'locale'])
    .execute();
  // Endpoint lookup: all translations of one locale.
  await db.schema
    .createIndex('lexeme_translations_locale_idx')
    .on('lexeme_translations')
    .column('locale')
    .execute();

  await db.schema
    .createTable('lexeme_examples')
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('lexeme_id', 'text', (col) => col.notNull().references('lexemes.id').onDelete('cascade'))
    .addColumn('text', 'text', (col) => col.notNull())
    .addColumn('audio_url', 'text')
    .addColumn('sort_order', 'integer', (col) => col.notNull().defaultTo(0))
    .execute();
  await db.schema
    .createIndex('lexeme_examples_lexeme_idx')
    .on('lexeme_examples')
    .columns(['lexeme_id', 'sort_order'])
    .execute();

  await db.schema
    .createTable('lexeme_example_translations')
    .addColumn('example_id', 'text', (col) =>
      col.notNull().references('lexeme_examples.id').onDelete('cascade'),
    )
    .addColumn('locale', 'text', (col) => col.notNull())
    .addColumn('value', 'text', (col) => col.notNull())
    .addPrimaryKeyConstraint('lexeme_example_translations_pkey', ['example_id', 'locale'])
    .execute();
  await db.schema
    .createIndex('lexeme_example_translations_locale_idx')
    .on('lexeme_example_translations')
    .column('locale')
    .execute();

  // The one relation between units and lexemes: Unit.wordIds (by position) and
  // Lexeme.dayIds (join units.day, ordered by day) are both derived from it.
  await db.schema
    .createTable('unit_lexemes')
    .addColumn('unit_id', 'text', (col) => col.notNull().references('units.id').onDelete('cascade'))
    .addColumn('lexeme_id', 'text', (col) => col.notNull().references('lexemes.id').onDelete('cascade'))
    .addColumn('position', 'integer', (col) => col.notNull())
    .addPrimaryKeyConstraint('unit_lexemes_pkey', ['unit_id', 'lexeme_id'])
    .execute();
  await db.schema
    .createIndex('unit_lexemes_unit_position_idx')
    .on('unit_lexemes')
    .columns(['unit_id', 'position'])
    .execute();
  await db.schema.createIndex('unit_lexemes_lexeme_idx').on('unit_lexemes').column('lexeme_id').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of [
    'unit_lexemes',
    'lexeme_example_translations',
    'lexeme_examples',
    'lexeme_translations',
    'lexeme_adjectives',
    'lexeme_verbs',
    'lexeme_nouns',
    'lexemes',
  ]) {
    await db.schema.dropTable(table).execute();
  }
}
