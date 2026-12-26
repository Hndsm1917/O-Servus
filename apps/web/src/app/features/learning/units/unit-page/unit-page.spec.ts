import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, map, of, Subject, throwError } from 'rxjs';
import type { Exercise, Unit, Word } from '@o-servus/shared';

import { LexiconService } from '../../lexicon/lexicon.service';
import { WordIndexService } from '../../words/word-index.service';
import { UnitsProgressService } from '../units-progress.service';
import { UnitsService } from '../units.service';
import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { UnitPage } from './unit-page';

const WORDS: Word[] = Array.from({ length: 25 }, (_, i) => ({
  id: `w${i}`,
  term: `Wort ${i}`,
  partOfSpeech: 'noun',
  gender: 'das',
  article: 'das',
  plural: null,
  translation: `word ${i}`,
  example: null,
  exampleTranslation: null,
  unit: null,
  isAustrian: false
}));
const UNITS: Unit[] = [
  { id: 'day-1', day: 1, week: 1, title: 'Tag 1', grammarSummary: [], wordIds: [] },
  { id: 'day-2', day: 2, week: 1, title: 'Tag 2', grammarSummary: [], wordIds: WORDS.map((word) => word.id) }
];
const EXERCISES: Exercise[] = [
  {
    id: 'e1',
    type: 'gap-fill',
    instructions: 'A',
    items: [{ textBefore: 'Ich', textAfter: 'Pizza.', hint: 'essen', answer: 'habe' }]
  },
  { id: 'e2', type: 'speaking', instructions: 'B', prompts: ['x'], checklist: ['y'] }
];

describe('UnitPage', () => {
  const day = new BehaviorSubject('1');
  let getExercises: (unitId: string) => ReturnType<UnitsService['getExercises']>;
  let progress: UnitsProgressService;
  const words = signal<Word[]>([]);
  const lexiconFailed = signal(false);
  const retryLexicon = vi.fn();
  let units: ReturnType<UnitsService['getUnits']>;

  async function setup() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [UnitPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: day.pipe(map((value) => convertToParamMap({ day: value }))) }
        },
        { provide: WordIndexService, useValue: { all: words } },
        { provide: LexiconService, useValue: { failed: lexiconFailed, retry: retryLexicon } },
        {
          provide: UnitsService,
          useValue: { getUnits: () => units, getExercises: (id: string) => getExercises(id) }
        }
      ]
    });
    progress = TestBed.inject(UnitsProgressService);
    const fixture = TestBed.createComponent(UnitPage);
    await fixture.whenStable();
    return fixture;
  }

  beforeEach(() => {
    day.next('1');
    words.set([]);
    lexiconFailed.set(false);
    units = of(UNITS);
    getExercises = () => of(EXERCISES);
  });

  it('should show the all-done summary only when every exercise is completed', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.unit-page__summary')).toBeNull();
    expect(el.querySelector('.unit-page__reset')).toBeNull();

    progress.markCompleted('e1');
    progress.markCompleted('e2');
    await fixture.whenStable();

    expect(el.querySelector('.unit-page__summary')).not.toBeNull();
  });

  it('should make runners usable again after reset day', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;

    // Complete the gap-fill through the UI.
    const input = el.querySelector<HTMLInputElement>('.exercise-items input[type="text"]')!;
    input.value = 'habe';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.exercise-items__footer button')!.click();
    await fixture.whenStable();

    // Complete the speaking task through the UI.
    el.querySelector<HTMLInputElement>('.speaking input[type="checkbox"]')!.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.speaking__done-btn')!.click();
    await fixture.whenStable();

    expect(progress.completed().size).toBe(2);
    expect(el.querySelector<HTMLInputElement>('.exercise-items input')!.disabled).toBe(true);

    el.querySelector<HTMLButtonElement>('.unit-page__reset')!.click();
    await fixture.whenStable();

    expect(progress.completed().size).toBe(0);
    const again = el.querySelector<HTMLInputElement>('.exercise-items input[type="text"]')!;
    expect(again.disabled).toBe(false);
    expect(again.value).toBe('');
    expect(el.querySelector('.exercise-items__footer button')).not.toBeNull();
    expect(el.querySelector<HTMLInputElement>('.speaking input[type="checkbox"]')!.checked).toBe(false);
    expect(el.querySelector('.speaking__done-btn')).not.toBeNull();
    expect(el.querySelector('.unit-page__summary')).toBeNull();
  });

  it('should move focus to the exercises heading on reset', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    progress.markCompleted('e1');
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('.unit-page__reset')!.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(el.querySelector('h2[tabindex="-1"]'));
    el.remove();
  });

  it('should show a coming-soon note when the exercises file is missing', async () => {
    getExercises = () => throwError(() => new HttpErrorResponse({ status: 404 }));
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.unit-page__coming-soon')).not.toBeNull();
    expect(el.querySelector('.unit-page__load-error')).toBeNull();
    expect(el.querySelector('.unit-page__summary')).toBeNull();
    expect(el.querySelector('.unit-page__progress')).toBeNull();
  });

  it('should show a load error, not coming-soon, for a 500', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getExercises = () => throwError(() => new HttpErrorResponse({ status: 500 }));
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.unit-page__load-error')).not.toBeNull();
    expect(el.querySelector('.unit-page__coming-soon')).toBeNull();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('should tell a day that is not there from one that could not be loaded or is on its way', async () => {
    const heading = async (): Promise<string[]> => {
      TestBed.resetTestingModule();
      const host = (await setup()).nativeElement as HTMLElement;
      return [...host.querySelectorAll('h1, .notice__title, .page__empty')].map((e) => e.textContent?.trim() ?? '');
    };
    day.next('99');
    expect(await heading()).toEqual(['Day not found']);
    units = throwError(() => new HttpErrorResponse({ status: 500 }));
    expect(await heading()).toEqual([
      'Day 99',
      'The days of the course could not be loaded. Please try again later.'
    ]);
    units = new Subject<Unit[]>();
    expect(await heading()).toEqual(['Day 99', 'Loading…']);
    day.next('abc');
    expect(await heading()).toEqual(['Day not found']);
  });

  it('should say why the words of the day are not there', async () => {
    lexiconFailed.set(true);
    const host = (await setup()).nativeElement as HTMLElement;

    expect(host.querySelector('[role="alert"]')?.textContent).toContain('The lexicon could not be loaded.');
    expect(retryLexicon).toHaveBeenCalled();
  });

  it('should not show the previous day while the next day is loading', async () => {
    const pending = new Subject<Exercise[]>();
    getExercises = (id) => (id === 'day-1' ? of(EXERCISES) : pending);
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.unit-page__exercise').length).toBe(2);

    day.next('2');
    await fixture.whenStable();

    expect(el.querySelectorAll('.unit-page__exercise').length).toBe(0);
    expect(el.querySelector('.unit-page__progress')).toBeNull();
    expect(el.querySelector('.unit-page__coming-soon')).toBeNull();
  });

  it('should fold a long word list and leave a short one open', async () => {
    day.next('2');
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;

    words.set(WORDS.slice(0, 24));
    await fixture.whenStable();
    expect(el.querySelector('details')?.open).toBe(true);

    words.set(WORDS);
    await fixture.whenStable();
    expect(el.querySelector('details')?.open).toBe(false);
  });

  it('should move focus to the title of a drill marked as done', async () => {
    getExercises = () => of([{ id: 'd1', type: 'word-drill', instructions: 'Drill', mode: 'translation' }]);
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.unit-page__drill-done')!.click();
    await fixture.whenStable();

    expect(el.querySelector('.unit-page__drill-done')).toBeNull();
    expect(document.activeElement).toBe(el.querySelector('.unit-page__exercise h3'));
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    const fixture = await setup();

    expect(await axeViolations(fixture.nativeElement as HTMLElement)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);
});
