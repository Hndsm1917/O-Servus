import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import type { Exercise, Unit } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { PageTitleStrategy } from '../../../../core/layout/page-title.strategy';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { LexiconService } from '../../lexicon/lexicon.service';
import { WordIndexService } from '../../words/word-index.service';
import { WordsTrainer } from '../../words/words-trainer/words-trainer';
import { ExerciseFreeProduction } from '../exercises/exercise-free-production/exercise-free-production';
import { ExerciseItems } from '../exercises/exercise-items/exercise-items';
import { ExerciseSpeaking } from '../exercises/exercise-speaking/exercise-speaking';
import { UnitsProgressService } from '../units-progress.service';
import { UnitsService } from '../units.service';

@Component({
  selector: 'app-unit-page',
  imports: [
    ContentLang,
    CourseEmpty,
    ExerciseFreeProduction,
    ExerciseItems,
    ExerciseSpeaking,
    RouterLink,
    WordsTrainer
  ],
  templateUrl: './unit-page.html',
  styleUrl: './unit-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnitPage {
  private readonly route = inject(ActivatedRoute);
  private readonly unitsService = inject(UnitsService);
  private readonly wordIndex = inject(WordIndexService);
  private readonly lexicon = inject(LexiconService);
  private readonly pageTitle = inject(PageTitleStrategy);

  protected readonly locale = inject(LocaleService);
  protected readonly progress = inject(UnitsProgressService);

  protected readonly day = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('day')))),
    { initialValue: NaN }
  );

  private readonly answer = toSignal(
    this.unitsService.getUnits().pipe(catchError(() => of('failed' as const))),
    { initialValue: null }
  );
  private readonly units = computed<Unit[] | null>(() => {
    const answer = this.answer();
    return answer === 'failed' ? null : answer;
  });
  private readonly words = this.wordIndex.all;

  protected readonly failed = computed(() => this.answer() === 'failed');
  protected readonly courseEmpty = computed(() => this.units()?.length === 0);
  /** The words of the day come from the lexicon. */
  protected readonly lexiconFailed = this.lexicon.failed;

  protected readonly unit = computed<Unit | null>(
    () => this.units()?.find((unit) => unit.day === this.day()) ?? null
  );

  /** The course is here and has no such day. "abc" is none in any course. */
  protected readonly missing = computed(
    () => !Number.isInteger(this.day()) || (this.units() !== null && this.unit() === null)
  );

  /** Exercises paired with the unit id they were loaded for, so a day switch never shows stale data. */
  private readonly loadedExercises = toSignal(
    this.route.paramMap.pipe(
      map((params) => Number(params.get('day'))),
      switchMap((day) =>
        this.unitsService.getUnits().pipe(
          // Said once, by `failed`.
          catchError(() => of<Unit[]>([])),
          map((units) => units.find((unit) => unit.day === day) ?? null),
          switchMap((unit) =>
            unit
              ? this.unitsService.getExercises(unit.id).pipe(
                  map((list) => ({ unitId: unit.id, list, failed: false })),
                  // A missing exercises/<id>.json means "not generated yet".
                  // Anything else (500, offline, bad JSON) is a real failure.
                  catchError((error: unknown) => {
                    if (error instanceof HttpErrorResponse && error.status === 404) {
                      return of({ unitId: unit.id, list: [] as Exercise[], failed: false });
                    }
                    console.error('Failed to load exercises', error);
                    return of({ unitId: unit.id, list: [] as Exercise[], failed: true });
                  })
                )
              : of({ unitId: null, list: [] as Exercise[], failed: false })
          )
        )
      )
    ),
    { initialValue: null }
  );

  protected readonly exercisesReady = computed(() => {
    const loaded = this.loadedExercises();
    const unit = this.unit();
    return !!loaded && !!unit && loaded.unitId === unit.id;
  });

  protected readonly loadFailed = computed(
    () => this.exercisesReady() && (this.loadedExercises()?.failed ?? false)
  );

  protected readonly exercises = computed<Exercise[]>(() =>
    this.exercisesReady() ? (this.loadedExercises()?.list ?? []) : []
  );

  private readonly exercisesHeading = viewChild<ElementRef<HTMLElement>>('exercisesHeading');

  protected readonly unitWords = computed(() => {
    const unit = this.unit();
    if (!unit) return [];

    const allowed = new Set(unit.wordIds);
    return this.words().filter((word) => allowed.has(word.id));
  });

  protected readonly completedCount = computed(() => {
    const completed = this.progress.completed();
    return this.exercises().filter((exercise) => completed.has(exercise.id)).length;
  });

  protected readonly allDone = computed(
    () => this.exercises().length > 0 && this.completedCount() === this.exercises().length
  );

  constructor() {
    this.lexicon.retry();

    // The route names the tab "Day 99" before anybody knows that there is none.
    // It does so on every change of the day, so the day is read here as well.
    effect(() => {
      this.day();
      this.pageTitle.rename(this.missing() ? 'unit-missing' : 'unit');
    });
  }

  protected resetDay(): void {
    this.progress.reset(this.exercises().map((exercise) => exercise.id));
    // The reset button disappears, so keep keyboard focus inside the section.
    this.exercisesHeading()?.nativeElement.focus();
  }

  protected markCompleted(exerciseId: string): void {
    this.progress.markCompleted(exerciseId);
  }

  protected isCompleted(exerciseId: string): boolean {
    return this.progress.completed().has(exerciseId);
  }
}
