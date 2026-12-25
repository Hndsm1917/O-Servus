import { Inject, Injectable } from '@nestjs/common';
import type { LevelId, LexiconResponse } from '@o-servus/shared';
import { type Kysely, sql, type Transaction } from 'kysely';
import type { DB } from '../database/db.generated.js';
import { currentLexicon, readSnapshot } from '../database/snapshot.js';
import type { Database } from '../database/create-db.js';
import { DATABASE } from '../database/database.module.js';
import { type ExampleRow, type LexemeRow, type LexemeUnitRow, toLexemes } from './lexicon.mapper.js';

export interface LexiconMeta {
  /** Locale the content was authored in; the fallback for every other request. */
  defaultLocale: string;
  userLevel: string;
}

type Q = Kysely<DB> | Transaction<DB>;

@Injectable()
export class LexiconRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * What learners read, in one read-only REPEATABLE READ transaction so a
   * concurrent seed cannot produce a half-old, half-new body: the current
   * release, or the tables until there is one. `null` means nothing is loaded.
   */
  loadPublished(requestedLocale: string | undefined): Promise<LexiconResponse | null> {
    return readSnapshot(
      this.db,
      async (trx) => (await currentLexicon(trx)) ?? (await this.readTables(trx, requestedLocale)),
    );
  }

  /** The word tables, including words that are ready but not published yet. */
  async readTables(trx: Transaction<DB>, requestedLocale?: string): Promise<LexiconResponse | null> {
    const meta = await this.findMeta(trx);
    if (!meta) return null;
    const locale =
      requestedLocale && (await this.hasTranslations(trx, requestedLocale))
        ? requestedLocale
        : meta.defaultLocale;
    const [lexemes, examples, lexemeUnits] = await Promise.all([
      this.findLexemes(trx, locale, meta.defaultLocale),
      this.findExamples(trx, locale, meta.defaultLocale),
      this.findLexemeUnits(trx),
    ]);
    return { locale, userLevel: meta.userLevel as LevelId, lexemes: toLexemes(lexemes, examples, lexemeUnits) };
  }

  private async findMeta(db: Q): Promise<LexiconMeta | null> {
    const rows = await db
      .selectFrom('content_meta')
      .select(['key', 'value'])
      .where('key', 'in', ['lexicon.locale', 'lexicon.userLevel'])
      .execute();
    const byKey = new Map(rows.map((row) => [row.key, row.value]));
    const defaultLocale = byKey.get('lexicon.locale');
    const userLevel = byKey.get('lexicon.userLevel');
    return defaultLocale && userLevel ? { defaultLocale, userLevel } : null;
  }

  private async hasTranslations(db: Q, locale: string): Promise<boolean> {
    const row = await db
      .selectFrom('lexeme_translations')
      .select('lexeme_id')
      .where('locale', '=', locale)
      .limit(1)
      .executeTakeFirst();
    return row !== undefined;
  }

  /** Lexemes in file order; a missing translation falls back to the default locale. */
  private findLexemes(db: Q, locale: string, defaultLocale: string): Promise<LexemeRow[]> {
    return db
      .selectFrom('lexemes as l')
      .leftJoin('lexeme_translations as t', (join) =>
        join.onRef('t.lexeme_id', '=', 'l.id').on('t.locale', '=', locale),
      )
      .leftJoin('lexeme_translations as d', (join) =>
        join.onRef('d.lexeme_id', '=', 'l.id').on('d.locale', '=', defaultLocale),
      )
      .leftJoin('lexeme_nouns as n', 'n.lexeme_id', 'l.id')
      .leftJoin('lexeme_verbs as v', 'v.lexeme_id', 'l.id')
      .leftJoin('lexeme_adjectives as a', 'a.lexeme_id', 'l.id')
      .select([
        'l.id',
        'l.kind',
        'l.level',
        'l.headword',
        'l.part_of_speech',
        'l.is_austrian',
        'l.standard_variant',
        'l.image_url',
        'l.audio_url',
        sql<string>`coalesce(t.value, d.value, '')`.as('translation'),
        'n.article as n_article',
        'n.plural as n_plural',
        'n.genitive as n_genitive',
        'v.auxiliary as v_auxiliary',
        'v.is_separable as v_is_separable',
        'v.is_irregular as v_is_irregular',
        'v.present_ich as v_present_ich',
        'v.present_du as v_present_du',
        'v.present_er as v_present_er',
        'v.present_wir as v_present_wir',
        'v.present_ihr as v_present_ihr',
        'v.present_sie as v_present_sie',
        'v.praeteritum as v_praeteritum',
        'v.partizip_2 as v_partizip_2',
        sql<boolean>`a.lexeme_id is not null`.as('a_present'),
        'a.comparative as a_comparative',
        'a.superlative as a_superlative',
      ])
      .orderBy('l.position')
      .execute();
  }

  private findExamples(db: Q, locale: string, defaultLocale: string): Promise<ExampleRow[]> {
    return db
      .selectFrom('lexeme_examples as e')
      .leftJoin('lexeme_example_translations as t', (join) =>
        join.onRef('t.example_id', '=', 'e.id').on('t.locale', '=', locale),
      )
      .leftJoin('lexeme_example_translations as d', (join) =>
        join.onRef('d.example_id', '=', 'e.id').on('d.locale', '=', defaultLocale),
      )
      .select([
        'e.id',
        'e.lexeme_id',
        'e.text',
        'e.audio_url',
        sql<string>`coalesce(t.value, d.value, '')`.as('translation'),
      ])
      .orderBy('e.lexeme_id')
      .orderBy('e.sort_order')
      .execute();
  }

  /** (lexeme, day) pairs derived from unit_lexemes joined to units. */
  private findLexemeUnits(db: Q): Promise<LexemeUnitRow[]> {
    return db
      .selectFrom('unit_lexemes as ul')
      .innerJoin('units as u', 'u.id', 'ul.unit_id')
      .select(['ul.lexeme_id', 'u.day'])
      .orderBy('ul.lexeme_id')
      .orderBy('u.day')
      .execute();
  }
}
