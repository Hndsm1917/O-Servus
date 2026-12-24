import type { Exercise, TheoryBlock, Unit } from '@o-servus/shared';
import type { Json } from '../database/db.generated.js';

export interface UnitRow {
  id: string;
  day: number;
  week: number;
  title: string;
  grammar_summary: Json;
}

export interface ExerciseRow {
  id: string;
  type: string;
  payload: Json;
}

/** wordIds must already be ordered by unit_lexemes.position. */
export function toUnit(row: UnitRow, wordIds: string[]): Unit {
  return {
    id: row.id,
    day: row.day,
    week: row.week,
    title: row.title,
    // Written only by the seed from a typed Unit, so the JSON shape is trusted.
    grammarSummary: row.grammar_summary as unknown as TheoryBlock[],
    wordIds,
  };
}

export function toExercise(row: ExerciseRow): Exercise {
  return { id: row.id, type: row.type, ...(row.payload as object) } as unknown as Exercise;
}
