import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, of, switchMap } from 'rxjs';
import type { Exercise, Unit } from '@o-servus/shared';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { WordIndexService } from '../../words/word-index.service';
import { WordsTrainer } from '../../words/words-trainer/words-trainer';
import { ExerciseFreeProduction } from '../exercises/exercise-free-production/exercise-free-production';
import { ExerciseItems } from '../exercises/exercise-items/exercise-items';
import { ExerciseSpeaking } from '../exercises/exercise-speaking/exercise-speaking';
import { UnitsProgressService } from '../units-progress.service';
import { UnitsService } from '../units.service';

@Component({
  selector: 'app-unit-page',
  imports: [ExerciseFreeProduction, ExerciseItems, ExerciseSpeaking, RouterLink, WordsTrainer],
  templateUrl: './unit-page.html',
  styleUrl: './unit-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnitPage {
  private readonly route = inject(ActivatedRoute);
  private readonly unitsService = inject(UnitsService);
  private readonly wordIndex = inject(WordIndexService);

  protected readonly locale = inject(LocaleService);
  protected readonly progress = inject(UnitsProgressService);

  private readonly day = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('day')))),
    { initialValue: NaN }
  );

  private readonly units = toSignal(this.unitsService.getUnits(), { initialValue: [] });
  private readonly words = this.wordIndex.all;

  protected readonly loaded = computed(() => this.units().length > 0);

  protected readonly unit = computed<Unit | null>(
    () => this.units().find((unit) => unit.day === this.day()) ?? null
  );

  protected readonly exercises = toSignal(
    this.route.paramMap.pipe(
      map((params) => Number(params.get('day'))),
      switchMap((day) =>
        this.unitsService.getUnits().pipe(
          map((units) => units.find((unit) => unit.day === day) ?? null),
          switchMap((unit) => (unit ? this.unitsService.getExercises(unit.id) : of([] as Exercise[])))
        )
      )
    ),
    { initialValue: [] as Exercise[] }
  );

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

  /** Bumped on reset so the exercise runners are re-created with fresh state. */
  protected readonly runKey = signal(0);

  protected resetDay(): void {
    this.progress.reset(this.exercises().map((exercise) => exercise.id));
    this.runKey.update((key) => key + 1);
  }

  protected markCompleted(exerciseId: string): void {
    this.progress.markCompleted(exerciseId);
  }

  protected isCompleted(exerciseId: string): boolean {
    return this.progress.completed().has(exerciseId);
  }
}
