import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Exercise, LexiconResponse, Unit } from '@o-servus/shared';

export interface SeedSource {
  lexicon: LexiconResponse;
  units: Unit[];
  /** unit id -> exercises in file order. */
  exercises: Map<string, Exercise[]>;
}

/** apps/web/public/data, resolved from src/seed or dist/seed (same depth). */
export function defaultDataDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../web/public/data');
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

export async function readSeedSource(dataDir: string = defaultDataDir()): Promise<SeedSource> {
  const { lexemes, locale, userLevel } = await readJson<LexiconResponse>(
    path.join(dataDir, 'lexicon.json'),
  );
  const units = await readJson<Unit[]>(path.join(dataDir, 'units.json'));

  const exercises = new Map<string, Exercise[]>();
  const exerciseDir = path.join(dataDir, 'exercises');
  const unitIds = new Set(units.map((unit) => unit.id));
  // git keeps no empty folder: without exercises there is none.
  const files = await readdir(exerciseDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const file of files.sort()) {
    if (!file.endsWith('.json')) continue;
    const unitId = file.slice(0, -'.json'.length);
    if (!unitIds.has(unitId)) {
      throw new Error(`exercises/${file} does not belong to any unit in units.json`);
    }
    exercises.set(unitId, await readJson<Exercise[]>(path.join(exerciseDir, file)));
  }

  assertDaysMatchUnits(lexemes, units);
  return { lexicon: { locale, userLevel, lexemes }, units, exercises };
}

/**
 * Lexeme.dayIds is derived from units' wordIds in the database (one relation),
 * so the two files must agree or the API could not reproduce lexicon.json.
 */
export function assertDaysMatchUnits(lexemes: LexiconResponse['lexemes'], units: Unit[]): void {
  const daysByLexeme = new Map<string, number[]>();
  for (const unit of units) {
    for (const id of unit.wordIds) daysByLexeme.set(id, [...(daysByLexeme.get(id) ?? []), unit.day]);
  }
  for (const lexeme of lexemes) {
    const derived = (daysByLexeme.get(lexeme.id) ?? []).sort((a, b) => a - b);
    if (JSON.stringify(derived) !== JSON.stringify(lexeme.dayIds)) {
      throw new Error(
        `lexicon.json dayIds of "${lexeme.id}" (${lexeme.dayIds.join(',')}) do not match units.json wordIds (${derived.join(',')})`,
      );
    }
  }
}
