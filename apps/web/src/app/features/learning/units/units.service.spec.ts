import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../../../core/api/content-source';
import { UnitsService } from './units.service';

describe('UnitsService', () => {
  let http: HttpTestingController;

  function setup(apiBaseUrl: string): UnitsService {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: apiBaseUrl }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(UnitsService);
  }

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('reads static files without an API', () => {
    const service = setup('');
    service.getUnits().subscribe();
    service.getExercises('day-2').subscribe();
    http.expectOne('data/units.json').flush([]);
    http.expectOne('data/exercises/day-2.json').flush([]);
  });

  it('reads API endpoints when configured', () => {
    const service = setup('/api');
    service.getUnits().subscribe();
    service.getExercises('day-2').subscribe();
    http.expectOne('/api/units').flush([]);
    http.expectOne('/api/units/day-2/exercises').flush([]);
  });

  it('falls back to static units on a 5xx', () => {
    const service = setup('/api');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let result: unknown;
    service.getUnits().subscribe((r) => (result = r));
    http.expectOne('/api/units').flush('', { status: 502, statusText: 'Bad Gateway' });
    http.expectOne('data/units.json').flush([{ id: 'day-1' }]);
    expect(result).toEqual([{ id: 'day-1' }]);
  });

  it('surfaces 404 for a unit without exercises', () => {
    const service = setup('/api');
    let error: unknown;
    service.getExercises('day-99').subscribe({ error: (e: unknown) => (error = e) });
    http.expectOne('/api/units/day-99/exercises').flush('', { status: 404, statusText: 'NF' });
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(404);
  });
});
