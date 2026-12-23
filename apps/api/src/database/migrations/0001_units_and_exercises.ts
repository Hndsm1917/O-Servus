import { type Kysely, sql } from 'kysely';

const EXERCISE_TYPES = [
  'transform',
  'gap-fill',
  'multiple-choice',
  'free-production',
  'speaking',
  'word-drill',
];

export async function up(db: Kysely<unknown>): Promise<void> {
  // Small key/value table for facts about the content set itself (e.g. the
  // lexicon's default user level until real users exist).
  await db.schema
    .createTable('content_meta')
    .addColumn('key', 'text', (col) => col.primaryKey())
    .addColumn('value', 'text', (col) => col.notNull())
    .execute();

  await db.schema
    .createTable('units')
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('day', 'integer', (col) => col.notNull())
    .addColumn('week', 'integer', (col) => col.notNull())
    .addColumn('title', 'text', (col) => col.notNull())
    // Ordered list of { type, text } blocks, stored as the API returns them.
    .addColumn('grammar_summary', 'jsonb', (col) => col.notNull())
    // Order of units in the course (file order); the API lists by this.
    .addColumn('position', 'integer', (col) => col.notNull())
    .addCheckConstraint('units_day_positive', sql`day > 0`)
    .addCheckConstraint('units_week_positive', sql`week > 0`)
    .execute();
  // DEFERRABLE so one seed transaction can swap or renumber days between units.
  await sql`alter table units add constraint units_day_key unique (day) deferrable initially deferred`.execute(
    db,
  );
  await db.schema.createIndex('units_position_idx').on('units').column('position').execute();

  await db.schema
    .createTable('exercises')
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('unit_id', 'text', (col) => col.notNull().references('units.id').onDelete('cascade'))
    .addColumn('type', 'text', (col) => col.notNull())
    // Everything except id and type; the shape depends on the type.
    .addColumn('payload', 'jsonb', (col) => col.notNull())
    .addColumn('position', 'integer', (col) => col.notNull())
    .addCheckConstraint(
      'exercises_type_check',
      sql`type in (${sql.join(EXERCISE_TYPES.map((t) => sql.lit(t)))})`,
    )
    .addCheckConstraint('exercises_payload_object', sql`jsonb_typeof(payload) = 'object'`)
    .execute();
  // Not UNIQUE: re-ordering exercises in one seed upsert must not trip over itself.
  await db.schema
    .createIndex('exercises_unit_position_idx')
    .on('exercises')
    .columns(['unit_id', 'position'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('exercises').execute();
  await db.schema.dropTable('units').execute();
  await db.schema.dropTable('content_meta').execute();
}
