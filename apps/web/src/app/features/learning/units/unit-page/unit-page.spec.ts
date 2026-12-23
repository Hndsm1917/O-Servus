import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { Exercise, Unit } from '@o-servus/shared';

import { WordIndexService } from '../../words/word-index.service';
import { UnitsProgressService } from '../units-progress.service';
import { UnitsService } from '../units.service';
import { UnitPage } from './unit-page';

const UNIT: Unit = { id: 'day-1', day: 1, week: 1, title: 'Tag 1', grammarSummary: [], wordIds: [] };
const EXERCISES: Exercise[] = [
  { id: 'e1', type: 'speaking', instructions: 'A', prompts: ['x'], checklist: ['y'] },
  { id: 'e2', type: 'word-drill', instructions: 'B', mode: 'gender' }
];

describe('UnitPage day summary', () => {
  let progress: UnitsProgressService;

  async function setup() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [UnitPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ day: '1' })) } },
        { provide: WordIndexService, useValue: { all: signal([]) } },
        { provide: UnitsService, useValue: { getUnits: () => of([UNIT]), getExercises: () => of(EXERCISES) } }
      ]
    });
    progress = TestBed.inject(UnitsProgressService);
    const fixture = TestBed.createComponent(UnitPage);
    await fixture.whenStable();
    return fixture;
  }

  it('shows the summary and reset only after completion, and reset clears progress', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.unit-page__summary-text')).toBeNull();
    expect(el.querySelector('.unit-page__reset')).toBeNull();

    progress.markCompleted('e1');
    progress.markCompleted('e2');
    await fixture.whenStable();
    expect(el.querySelector('.unit-page__summary-text')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('.unit-page__reset')?.click();
    await fixture.whenStable();

    expect(progress.completed().size).toBe(0);
    expect(el.querySelector('.unit-page__summary-text')).toBeNull();
    expect(el.querySelector('.unit-page__reset')).toBeNull();
  });
});
