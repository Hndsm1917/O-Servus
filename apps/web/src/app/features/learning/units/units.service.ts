import { inject, Injectable } from '@angular/core';
import { type Observable, shareReplay } from 'rxjs';
import type { Exercise, Unit } from '@o-servus/shared';

import { ContentSource } from '../../../core/api/content-source';

/**
 * Unit catalog and per-unit exercise sets. Content comes from the API when
 * configured, else from the static snapshots in public/data (ContentSource):
 * exercises live in one file per unit so a unit page only loads its own set.
 *
 * Loaded content is kept for the visit: going back renders the page at once, at
 * its full height, so the router can return the reader to the same place. A
 * failed request is not kept and runs again next time.
 */
@Injectable({ providedIn: 'root' })
export class UnitsService {
  private readonly content = inject(ContentSource);

  private readonly units = this.content
    .get<Unit[]>({ apiPath: 'units', staticPath: 'data/units.json' })
    .pipe(shareReplay(1));

  private readonly exercises = new Map<string, Observable<Exercise[]>>();

  getUnits(): Observable<Unit[]> {
    return this.units;
  }

  getExercises(unitId: string): Observable<Exercise[]> {
    const known = this.exercises.get(unitId);
    if (known) return known;

    const exercises = this.content
      .get<Exercise[]>({
        apiPath: `units/${unitId}/exercises`,
        staticPath: `data/exercises/${unitId}.json`
      })
      .pipe(shareReplay(1));
    this.exercises.set(unitId, exercises);
    return exercises;
  }
}
