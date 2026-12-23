import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { Exercise, Unit } from '@o-servus/shared';

import { ContentSource } from '../../../core/api/content-source';

/**
 * Unit catalog and per-unit exercise sets. Content comes from the API when
 * configured, else from the static snapshots in public/data (ContentSource):
 * exercises live in one file per unit so a unit page only loads its own set.
 */
@Injectable({ providedIn: 'root' })
export class UnitsService {
  private readonly content = inject(ContentSource);

  getUnits(): Observable<Unit[]> {
    return this.content.get<Unit[]>({ apiPath: 'units', staticPath: 'data/units.json' });
  }

  getExercises(unitId: string): Observable<Exercise[]> {
    return this.content.get<Exercise[]>({
      apiPath: `units/${unitId}/exercises`,
      staticPath: `data/exercises/${unitId}.json`
    });
  }
}
