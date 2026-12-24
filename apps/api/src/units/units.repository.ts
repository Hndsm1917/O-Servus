import { Inject, Injectable } from '@nestjs/common';
import type { Exercise, Unit } from '@o-servus/shared';
import type { Transaction } from 'kysely';
import type { Database } from '../database/create-db.js';
import { DATABASE } from '../database/database.module.js';
import type { DB } from '../database/db.generated.js';
import { currentUnits, isContentLoaded, readSnapshot } from '../database/snapshot.js';
import { toExercise, toUnit } from './units.mapper.js';

/** Outcomes of a lookup that the controller maps to HTTP statuses. */
export const NOT_LOADED = 'not-loaded';
export const UNKNOWN_UNIT = 'unknown-unit';

@Injectable()
export class UnitsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * All units in course order (one snapshot): those of the current release, or
   * of the tables until there is one. `NOT_LOADED` on an unseeded database.
   */
  findAll(): Promise<Unit[] | typeof NOT_LOADED> {
    return readSnapshot(this.db, async (trx) => {
      if (!(await isContentLoaded(trx))) return NOT_LOADED;
      return (await currentUnits(trx)) ?? (await this.readTables(trx));
    });
  }

  /** The unit tables, including changes that are not published yet. */
  async readTables(trx: Transaction<DB>): Promise<Unit[]> {
    const [units, words] = await Promise.all([
      trx
        .selectFrom('units')
        .select(['id', 'day', 'week', 'title', 'grammar_summary'])
        .orderBy('position')
        .execute(),
      trx
        .selectFrom('unit_lexemes')
        .select(['unit_id', 'lexeme_id'])
        .orderBy('unit_id')
        .orderBy('position')
        .execute(),
    ]);

    const wordsByUnit = new Map<string, string[]>();
    for (const { unit_id, lexeme_id } of words) {
      const list = wordsByUnit.get(unit_id) ?? [];
      list.push(lexeme_id);
      wordsByUnit.set(unit_id, list);
    }
    return units.map((row) => toUnit(row, wordsByUnit.get(row.id) ?? []));
  }

  /**
   * Exercises of one unit in original order. `[]` means the unit exists but has
   * none; `UNKNOWN_UNIT` / `NOT_LOADED` are the other outcomes.
   */
  findExercises(unitId: string): Promise<Exercise[] | typeof UNKNOWN_UNIT | typeof NOT_LOADED> {
    return readSnapshot(this.db, async (trx) => {
      if (!(await isContentLoaded(trx))) return NOT_LOADED;
      const unit = await trx.selectFrom('units').select('id').where('id', '=', unitId).executeTakeFirst();
      if (!unit) return UNKNOWN_UNIT;
      const rows = await trx
        .selectFrom('exercises')
        .select(['id', 'type', 'payload'])
        .where('unit_id', '=', unitId)
        .orderBy('position')
        .execute();
      return rows.map(toExercise);
    });
  }
}
