import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import type { Exercise, Unit } from './models/unit.model';

/**
 * Reads static snapshots from public/data (same offline-MVP pattern as
 * WordsService): units.json is the unit catalog, exercises live in one
 * file per unit so a unit page only loads its own set.
 */
@Injectable({ providedIn: 'root' })
export class UnitsService {
  private readonly http = inject(HttpClient);

  getUnits(): Observable<Unit[]> {
    return this.http.get<Unit[]>('data/units.json');
  }

  getExercises(unitId: string): Observable<Exercise[]> {
    return this.http.get<Exercise[]>(`data/exercises/${unitId}.json`);
  }
}
