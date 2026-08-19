import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, of, switchMap } from 'rxjs';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { WordsService } from '../../words/words.service';
import { WordsTrainer } from '../../words/words-trainer/words-trainer';
import { ExerciseFreeProduction } from '../exercises/exercise-free-production/exercise-free-production';
import { ExerciseItems } from '../exercises/exercise-items/exercise-items';
import { ExerciseSpeaking } from '../exercises/exercise-speaking/exercise-speaking';
import type { Exercise, Unit } from '../models/unit.model';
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
  private readonly wordsService = inject(WordsService);

  protected readonly locale = inject(LocaleService);
  protected readonly progress = inject(UnitsProgressService);

  private readonly day = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('day')))),
    { initialValue: NaN }
  );

  private readonly units = toSignal(this.unitsService.getUnits(), { initialValue: [] });
  private readonly words = toSignal(this.wordsService.getWords(), { initialValue: [] });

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

  protected markCompleted(exerciseId: string): void {
    this.progress.markCompleted(exerciseId);
  }

  protected isCompleted(exerciseId: string): boolean {
    return this.progress.completed().has(exerciseId);
  }
}
