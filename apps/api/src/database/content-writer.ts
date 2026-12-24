import type { Lexeme } from '@o-servus/shared';
import { type Kysely, sql, type Transaction } from 'kysely';
import type { DB } from './db.generated.js';

export type Row = Record<string, unknown>;
/** Tables addressed by name at runtime; the typed Kysely<DB> cannot express that. */
export type LooseDb = Kysely<Record<string, Row>>;

const CHUNK = 500;

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Insert-or-update that only touches rows whose values really differ, so a
 * second run over unchanged files writes nothing (no new row versions).
 */
export async function upsert(
  db: LooseDb,
  table: string,
  conflictColumns: string[],
  rows: Row[],
  touchUpdatedAt = false,
): Promise<number> {
  const first = rows[0];
  if (!first) return 0;
  const columns = Object.keys(first);
  const updateColumns = columns.filter((c) => !conflictColumns.includes(c));
  let written = 0;

  for (const part of chunks(rows, CHUNK)) {
    const result = await db
      .insertInto(table)
      .values(part)
      .onConflict((oc) => {
        const target = oc.columns(conflictColumns);
        if (updateColumns.length === 0) return target.doNothing();
        const changed = sql<boolean>`(${sql.join(
          updateColumns.map((c) => sql.ref(`${table}.${c}`)),
        )}) is distinct from (${sql.join(updateColumns.map((c) => sql.ref(`excluded.${c}`)))})`;
        return target
          .doUpdateSet((eb) => ({
            ...Object.fromEntries(updateColumns.map((c) => [c, eb.ref(`excluded.${c}`)])),
            ...(touchUpdatedAt ? { updated_at: sql`now()` } : {}),
          }))
          .where(changed);
      })
      .executeTakeFirst();
    written += Number(result.numInsertedOrUpdatedRows ?? 0n);
  }
  return written;
}

/** One word per position, split into the rows of its tables. */
export function lexemeRows(lexemes: Lexeme[], locale: string, firstPosition = 0) {
  const rows = {
    lexemes: [] as Row[],
    nouns: [] as Row[],
    verbs: [] as Row[],
    adjectives: [] as Row[],
    translations: [] as Row[],
    examples: [] as Row[],
    exampleTranslations: [] as Row[],
  };

  lexemes.forEach((lexeme, index) => {
    rows.lexemes.push({
      id: lexeme.id,
      kind: lexeme.kind,
      level: lexeme.level,
      headword: lexeme.headword,
      part_of_speech: lexeme.partOfSpeech,
      is_austrian: lexeme.isAustrian,
      standard_variant: lexeme.standardVariant,
      image_url: lexeme.imageUrl,
      audio_url: lexeme.audioUrl,
      position: firstPosition + index,
    });
    rows.translations.push({ lexeme_id: lexeme.id, locale, value: lexeme.translation });

    if (lexeme.noun) {
      rows.nouns.push({
        lexeme_id: lexeme.id,
        article: lexeme.noun.article,
        plural: lexeme.noun.plural,
        genitive: lexeme.noun.genitive,
      });
    }
    if (lexeme.verb) {
      const v = lexeme.verb;
      rows.verbs.push({
        lexeme_id: lexeme.id,
        auxiliary: v.auxiliary,
        is_separable: v.separable,
        is_irregular: v.irregular,
        present_ich: v.present.ich,
        present_du: v.present.du,
        present_er: v.present.er,
        present_wir: v.present.wir,
        present_ihr: v.present.ihr,
        present_sie: v.present.sie,
        praeteritum: v.praeteritum,
        partizip_2: v.partizip2,
      });
    }
    if (lexeme.adjective) {
      rows.adjectives.push({
        lexeme_id: lexeme.id,
        comparative: lexeme.adjective.comparative,
        superlative: lexeme.adjective.superlative,
      });
    }
    lexeme.examples.forEach((example, order) => {
      rows.examples.push({
        id: example.id,
        lexeme_id: lexeme.id,
        text: example.text,
        audio_url: example.audioUrl,
        sort_order: order,
      });
      rows.exampleTranslations.push({ example_id: example.id, locale, value: example.translation });
    });
  });
  return rows;
}

/**
 * Writes one word the way the seed writes all of them. Translations into other
 * languages stay; forms and examples the word no longer has are removed.
 */
export async function writeLexeme(
  trx: Transaction<DB>,
  lexeme: Lexeme,
  locale: string,
  position: number,
): Promise<void> {
  const db = trx as unknown as LooseDb;
  const rows = lexemeRows([lexeme], locale, position);

  await upsert(db, 'lexemes', ['id'], rows.lexemes, true);
  await upsert(db, 'lexeme_translations', ['lexeme_id', 'locale'], rows.translations);
  for (const [table, forms] of [
    ['lexeme_nouns', rows.nouns],
    ['lexeme_verbs', rows.verbs],
    ['lexeme_adjectives', rows.adjectives],
  ] as const) {
    if (forms.length === 0) await trx.deleteFrom(table).where('lexeme_id', '=', lexeme.id).execute();
    else await upsert(db, table, ['lexeme_id'], forms);
  }

  const kept = lexeme.examples.map(({ id }) => id);
  let stale = trx.deleteFrom('lexeme_examples').where('lexeme_id', '=', lexeme.id);
  if (kept.length > 0) stale = stale.where('id', 'not in', kept);
  await stale.execute();
  await upsert(db, 'lexeme_examples', ['id'], rows.examples);
  await upsert(db, 'lexeme_example_translations', ['example_id', 'locale'], rows.exampleTranslations);
}
