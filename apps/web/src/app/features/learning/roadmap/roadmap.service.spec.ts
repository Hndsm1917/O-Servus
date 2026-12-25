import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Exercise, Roadmap, Unit } from '@o-servus/shared';

import { RoadmapService } from './roadmap.service';

const ROADMAP = {
  note: 'n',
  levels: [
    {
      id: 'a1',
      topics: [
        { id: 't1', dayIds: [1] },
        { id: 't2', dayIds: [2] }
      ],
      exam: { id: 'e1', dayIds: [] }
    }
  ]
} as unknown as Roadmap;

const UNITS = [
  { id: 'day-1', day: 1, title: 'One' },
  { id: 'day-2', day: 2, title: 'Two' }
] as unknown as Unit[];

const EXERCISES = [{ id: 'x1' }, { id: 'x2' }] as unknown as Exercise[];

describe('RoadmapService', () => {
  let http: HttpTestingController;
  let service: RoadmapService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(RoadmapService);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function loadBase(): void {
    http.expectOne('data/roadmap.json').flush(ROADMAP);
    http.expectOne('data/units.json').flush(UNITS);
  }

  it('treats a unit without exercises (404) as planned content, not a failure', () => {
    loadBase();
    http.expectOne('data/exercises/day-1.json').flush(EXERCISES);
    http
      .expectOne('data/exercises/day-2.json')
      .flush('', { status: 404, statusText: 'Not Found' });
    TestBed.tick();

    expect(service.loaded()).toBe(true);
    const topics = service.levels()[0].topics;
    expect(topics[0].progress.totalExercises).toBe(2);
    expect(topics[1].progress.totalExercises).toBe(0);
  });

  it('says that other errors are a failure, and asks again when told to', () => {
    loadBase();
    http.expectOne('data/exercises/day-1.json').flush(EXERCISES);
    http
      .expectOne('data/exercises/day-2.json')
      .flush('', { status: 500, statusText: 'Err' });
    TestBed.tick();

    expect(service.failed()).toBe(true);
    expect(service.loaded()).toBe(false);
    expect(service.levels()).toEqual([]);

    // What arrived is kept: only the map and the day that failed are asked for again.
    service.retry();
    // The old error says nothing about the new try.
    expect(service.failed()).toBe(false);
    expect(service.loaded()).toBe(false);
    http.expectOne('data/roadmap.json').flush(ROADMAP);
    http.expectOne('data/exercises/day-2.json').flush(EXERCISES);
    expect(service.failed()).toBe(false);
    expect(service.levels()).toHaveLength(1);

    service.retry();
    http.expectNone('data/roadmap.json');
  });
});
