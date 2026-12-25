import type {
  GermanArticle,
  GermanAuxiliary,
  LevelId,
  Lexeme,
  LexemeExample,
  LexemeKind,
  PartOfSpeech,
} from '@o-servus/shared';

/** One lexemes row with its optional noun/verb/adjective columns joined in (prefixed). */
export interface LexemeRow {
  id: string;
  kind: string;
  level: string;
  headword: string;
  part_of_speech: string | null;
  is_austrian: boolean;
  standard_variant: string | null;
  image_url: string | null;
  audio_url: string | null;
  translation: string;
  n_article: string | null;
  n_plural: string | null;
  n_genitive: string | null;
  v_auxiliary: string | null;
  v_is_separable: boolean | null;
  v_is_irregular: boolean | null;
  v_present_ich: string | null;
  v_present_du: string | null;
  v_present_er: string | null;
  v_present_wir: string | null;
  v_present_ihr: string | null;
  v_present_sie: string | null;
  v_praeteritum: string | null;
  v_partizip_2: string | null;
  a_present: boolean;
  a_comparative: string | null;
  a_superlative: string | null;
}

export interface ExampleRow {
  id: string;
  lexeme_id: string;
  text: string;
  audio_url: string | null;
  translation: string;
}

export interface LexemeUnitRow {
  lexeme_id: string;
  day: number;
}

/** Joins the rows of all words; examples and days arrive already sorted. */
export function toLexemes(rows: LexemeRow[], exampleRows: ExampleRow[], unitRows: LexemeUnitRow[]): Lexeme[] {
  const examples = groupBy(exampleRows, (row) => row.lexeme_id);
  const days = groupBy(unitRows, (row) => row.lexeme_id);
  return rows.map((row) =>
    toLexeme(
      row,
      examples.get(row.id) ?? [],
      (days.get(row.id) ?? []).map(({ day }) => day),
    ),
  );
}

// The CHECK constraints in the migrations guarantee these values, so the
// string columns are narrowed to the shared union types here and only here.
export function toLexeme(
  row: LexemeRow,
  examples: ExampleRow[],
  dayIds: number[],
): Lexeme {
  const lexeme: Lexeme = {
    id: row.id,
    kind: row.kind as LexemeKind,
    level: row.level as LevelId,
    headword: row.headword,
    partOfSpeech: row.part_of_speech as PartOfSpeech | null,
    translation: row.translation,
    isAustrian: row.is_austrian,
    standardVariant: row.standard_variant,
    imageUrl: row.image_url,
    audioUrl: row.audio_url,
    dayIds,
    examples: examples.map(toExample),
  };

  if (row.n_article !== null) {
    lexeme.noun = {
      article: row.n_article as GermanArticle,
      plural: row.n_plural,
      genitive: row.n_genitive,
    };
  }
  if (row.v_auxiliary !== null) {
    lexeme.verb = {
      auxiliary: row.v_auxiliary as GermanAuxiliary,
      separable: row.v_is_separable ?? false,
      irregular: row.v_is_irregular ?? false,
      present: {
        ich: row.v_present_ich ?? '',
        du: row.v_present_du ?? '',
        er: row.v_present_er ?? '',
        wir: row.v_present_wir ?? '',
        ihr: row.v_present_ihr ?? '',
        sie: row.v_present_sie ?? '',
      },
      praeteritum: row.v_praeteritum ?? '',
      partizip2: row.v_partizip_2 ?? '',
    };
  }
  if (row.a_present) {
    lexeme.adjective = { comparative: row.a_comparative, superlative: row.a_superlative };
  }
  return lexeme;
}

function toExample(row: ExampleRow): LexemeExample {
  return { id: row.id, text: row.text, translation: row.translation, audioUrl: row.audio_url };
}

/** Groups child rows by lexeme id, keeping their incoming (already sorted) order. */
export function groupBy<T, K>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const list = map.get(key(item));
    if (list) list.push(item);
    else map.set(key(item), [item]);
  }
  return map;
}
