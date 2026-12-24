import type { Exercise } from '@o-servus/shared';
import type { Transaction } from 'kysely';
import { lexemeRows, type LooseDb, type Row, upsert } from '../database/content-writer.js';
import type { Database } from '../database/create-db.js';
import type { DB } from '../database/db.generated.js';
import { countEdits, lockContent } from '../database/content-lock.js';
import type { SeedSource } from './seed-source.js';

export interface SeedReport {
  /** Rows inserted or actually modified by this run, per table. */
  written: Record<string, number>;
  /** Rows removed because they disappeared from the source files. */
  deleted: Record<string, number>;
  /** Row counts after the run. */
  counts: Record<string, number>;
}

const TABLES = [
  'units',
  'exercises',
  'lexemes',
  'lexeme_nouns',
  'lexeme_verbs',
  'lexeme_adjectives',
  'lexeme_translations',
  'lexeme_examples',
  'lexeme_example_translations',
  'unit_lexemes',
  'content_meta',
] as const;

/** Deletes rows of `table` whose key is not in `desired` (keys are joined with \u0000). */
async function deleteMissing(
  db: LooseDb,
  table: string,
  keyColumns: string[],
  desired: Row[],
): Promise<number> {
  const keyOf = (row: Row) => keyColumns.map((c) => String(row[c])).join('\u0000');
  const wanted = new Set(desired.map(keyOf));
  const existing = (await db
    .selectFrom(table)
    .select(keyColumns as never)
    .execute()) as Row[];
  const stale = existing.filter((row) => !wanted.has(keyOf(row)));

  for (const row of stale) {
    let query = db.deleteFrom(table);
    for (const column of keyColumns) query = query.where(column, '=', row[column] as never);
    await query.execute();
  }
  return stale.length;
}

/**
 * (headword, part_of_speech) is unique and a plain unique index cannot be
 * deferred, so two lexemes swapping headwords would collide mid-upsert. Rows
 * whose key is about to change get a throw-away headword first; the upsert
 * that follows writes the final values.
 */
async function vacateChangedHeadwords(db: LooseDb, desired: Row[]): Promise<void> {
  const want = new Map(desired.map((r) => [String(r['id']), r]));
  const existing = (await db
    .selectFrom('lexemes')
    .select(['id', 'headword', 'part_of_speech'] as never)
    .execute()) as Row[];
  for (const row of existing) {
    const target = want.get(String(row['id']));
    if (
      target &&
      (target['headword'] !== row['headword'] || target['part_of_speech'] !== row['part_of_speech'])
    ) {
      await db
        .updateTable('lexemes')
        .set({ headword: `~vacated~${String(row['id'])}`, part_of_speech: null } as never)
        .where('id', '=', row['id'] as never)
        .execute();
    }
  }
}

/** Writes the content tables from the source files. All SQL for seeding lives here. */
export class SeedRepository {
  constructor(private readonly db: Database) {}

  /**
   * The seed deletes what the files do not have. Once words are edited in the
   * admin the database is the source, so from then on it refuses to run.
   */
  async seed(source: SeedSource): Promise<SeedReport> {
    return this.db.transaction().execute(async (trx) => {
      await lockContent(trx);
      const edits = await countEdits(trx);
      if (edits) {
        throw new Error(
          `This database holds work done in the admin (${edits.drafts} drafts, ${edits.releases} releases). ` +
            'Seeding would delete it, so nothing was changed. Files are written from the database: pnpm content:export.',
        );
      }
      return this.run(trx, source);
    });
  }

  async counts(): Promise<Record<string, number>> {
    return this.countRows(this.db as unknown as LooseDb);
  }

  private async countRows(db: LooseDb): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const table of TABLES) {
      const row = await db
        .selectFrom(table)
        .select((eb) => eb.fn.countAll<string>().as('n'))
        .executeTakeFirstOrThrow();
      counts[table] = Number(row['n']);
    }
    return counts;
  }

  private async run(trx: Transaction<DB>, source: SeedSource): Promise<SeedReport> {
    const db = trx as unknown as LooseDb;
    const written: Record<string, number> = {};
    const deleted: Record<string, number> = {};
    const sync = async (
      table: string,
      keys: string[],
      rows: Row[],
      touchUpdatedAt = false,
      // Rows are removed by this key before the upsert; use the full row when
      // a moved row could otherwise collide with a unique constraint mid-way.
      deleteKeys: string[] = keys,
    ): Promise<void> => {
      deleted[table] = await deleteMissing(db, table, deleteKeys, rows);
      written[table] = await upsert(db, table, keys, rows, touchUpdatedAt);
    };

    const { lexicon, units, exercises } = source;
    const lx = lexemeRows(lexicon.lexemes, lexicon.locale);

    const unitRows: Row[] = units.map((unit, position) => ({
      id: unit.id,
      day: unit.day,
      week: unit.week,
      title: unit.title,
      grammar_summary: JSON.stringify(unit.grammarSummary),
      position,
    }));
    const exerciseRows: Row[] = [];
    for (const unit of units) {
      (exercises.get(unit.id) ?? []).forEach((exercise: Exercise, position) => {
        const { id, type, ...payload } = exercise;
        exerciseRows.push({
          id,
          unit_id: unit.id,
          type,
          payload: JSON.stringify(payload),
          position,
        });
      });
    }
    const unitLexemeRows: Row[] = units.flatMap((unit) =>
      unit.wordIds.map((lexemeId, position) => ({
        unit_id: unit.id,
        lexeme_id: lexemeId,
        position,
      })),
    );
    const metaRows: Row[] = [
      { key: 'lexicon.locale', value: lexicon.locale },
      { key: 'lexicon.userLevel', value: lexicon.userLevel },
    ];

    // Parents first (so FKs hold), then children. Per table, stale rows are
    // removed first, then the rest is upserted; vanished parents cascade.
    await sync('units', ['id'], unitRows);
    await vacateChangedHeadwords(db, lx.lexemes);
    await sync('lexemes', ['id'], lx.lexemes, true);
    await sync('lexeme_nouns', ['lexeme_id'], lx.nouns);
    await sync('lexeme_verbs', ['lexeme_id'], lx.verbs);
    await sync('lexeme_adjectives', ['lexeme_id'], lx.adjectives);
    await sync('lexeme_translations', ['lexeme_id', 'locale'], lx.translations);
    await sync('lexeme_examples', ['id'], lx.examples);
    await sync('lexeme_example_translations', ['example_id', 'locale'], lx.exampleTranslations);
    await sync('unit_lexemes', ['unit_id', 'lexeme_id'], unitLexemeRows);
    await sync('exercises', ['id'], exerciseRows);
    await sync('content_meta', ['key'], metaRows);

    return { written, deleted, counts: await this.countRows(db) };
  }
}
