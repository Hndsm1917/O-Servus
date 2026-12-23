import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import type { GapFillExercise, MultipleChoiceExercise, TransformExercise } from '@o-servus/shared';

import { LocaleService } from '../../../../../core/i18n/locale.service';

type ItemsExercise = TransformExercise | GapFillExercise | MultipleChoiceExercise;
type ItemResult = 'correct' | 'incorrect' | null;

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Runner for the three auto-checkable exercise types: transform
 * (stimulus → form), gap-fill (cloze) and multiple-choice. One "check"
 * validates all items; `completed` fires once everything is correct.
 */
@Component({
  selector: 'app-exercise-items',
  templateUrl: './exercise-items.html',
  styleUrl: './exercise-items.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExerciseItems {
  protected readonly locale = inject(LocaleService);

  readonly exercise = input.required<ItemsExercise>();
  readonly completed = output<void>();
  /** Persisted completion state; a true -> false flip (day reset) resets the runner. */
  readonly done = input(false);

  protected readonly answers = signal<string[]>([]);
  protected readonly selections = signal<(number | null)[]>([]);
  protected readonly results = signal<ItemResult[]>([]);
  protected readonly allCorrect = signal(false);
  protected readonly checkedOnce = signal(false);

  protected readonly multipleChoice = computed(() => {
    const exercise = this.exercise();
    return exercise.type === 'multiple-choice' ? exercise : null;
  });

  protected readonly gapFill = computed(() => {
    const exercise = this.exercise();
    return exercise.type === 'gap-fill' ? exercise : null;
  });

  protected readonly transform = computed(() => {
    const exercise = this.exercise();
    return exercise.type === 'transform' ? exercise : null;
  });

  protected readonly hasIncorrect = computed(() =>
    this.results().some((result) => result === 'incorrect')
  );

  constructor() {
    effect(() => {
      const exercise = this.exercise();
      untracked(() => this.resetState(exercise));
    });

    let wasDone = false;
    effect(() => {
      const done = this.done();
      untracked(() => {
        if (wasDone && !done) this.resetState(this.exercise());
        wasDone = done;
      });
    });
  }

  protected setAnswer(index: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.answers.update((answers) => answers.map((a, i) => (i === index ? value : a)));
  }

  protected select(index: number, optionIndex: number): void {
    if (this.allCorrect()) return;
    this.selections.update((selections) =>
      selections.map((s, i) => (i === index ? optionIndex : s))
    );
  }

  protected check(): void {
    const exercise = this.exercise();
    const results: ItemResult[] =
      exercise.type === 'multiple-choice'
        ? exercise.items.map((item, i) => (this.selections()[i] === item.correctIndex ? 'correct' : 'incorrect'))
        : exercise.items.map((item, i) => {
            const given = normalize(this.answers()[i] ?? '');
            const accepted = [item.answer, ...(item.accepted ?? [])].map(normalize);
            return accepted.includes(given) ? 'correct' : 'incorrect';
          });

    this.results.set(results);
    this.checkedOnce.set(true);

    if (results.every((result) => result === 'correct')) {
      this.allCorrect.set(true);
      this.completed.emit();
    }
  }

  private resetState(exercise: ItemsExercise): void {
    this.answers.set(exercise.items.map(() => ''));
    this.selections.set(exercise.items.map(() => null));
    this.results.set(exercise.items.map(() => null));
    this.allCorrect.set(false);
    this.checkedOnce.set(false);
  }
}
