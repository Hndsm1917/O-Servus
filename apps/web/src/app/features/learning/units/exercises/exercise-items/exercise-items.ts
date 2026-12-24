import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked
} from '@angular/core';
import type { GapFillExercise, MultipleChoiceExercise, TransformExercise } from '@o-servus/shared';

import { FocusOnRender } from '../../../../../core/a11y/focus-on-render.directive';
import { ContentLang } from '../../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../../core/i18n/locale.service';

type ItemsExercise = TransformExercise | GapFillExercise | MultipleChoiceExercise;
type ItemResult = 'correct' | 'incorrect' | 'empty';

interface CheckSummary {
  correct: number;
  incorrect: number;
  total: number;
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Runner for the three auto-checkable exercise types: transform
 * (stimulus → form), gap-fill (cloze) and multiple-choice. One "check"
 * validates all items; `completed` fires once everything is correct. Changing
 * an answer clears its verdict, so a new choice never looks already judged.
 */
@Component({
  selector: 'app-exercise-items',
  imports: [ContentLang, FocusOnRender, NgTemplateOutlet],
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
  protected readonly results = signal<(ItemResult | null)[]>([]);
  protected readonly allCorrect = signal(false);
  /** The last check in numbers; stays while the learner fixes the answers. */
  protected readonly lastCheck = signal<CheckSummary | null>(null);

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

  protected id(index: number, part: 'hint' | 'option' | 'verdict'): string {
    return `${this.exercise().id}-${index}-${part}`;
  }

  protected verdictLabel(result: ItemResult): string {
    const t = this.locale.t().exercises;
    switch (result) {
      case 'correct':
        return t.verdictCorrect;
      case 'incorrect':
        return t.verdictIncorrect;
      case 'empty':
        return t.verdictEmpty;
    }
  }

  protected setAnswer(index: number, value: string): void {
    this.clearResult(index);
    this.answers.update((answers) => answers.map((a, i) => (i === index ? value : a)));
  }

  protected select(index: number, optionIndex: number): void {
    if (this.allCorrect()) return;
    this.clearResult(index);
    this.selections.update((selections) =>
      selections.map((s, i) => (i === index ? optionIndex : s))
    );
  }

  protected check(): void {
    const exercise = this.exercise();
    const results: ItemResult[] =
      exercise.type === 'multiple-choice'
        ? exercise.items.map((item, i) => {
            const selection = this.selections()[i] ?? null;
            if (selection === null) return 'empty';
            return selection === item.correctIndex ? 'correct' : 'incorrect';
          })
        : exercise.items.map((item, i) => {
            const given = normalize(this.answers()[i] ?? '');
            if (given === '') return 'empty';
            const accepted = [item.answer, ...(item.accepted ?? [])].map(normalize);
            return accepted.includes(given) ? 'correct' : 'incorrect';
          });

    this.results.set(results);
    this.lastCheck.set({
      correct: results.filter((result) => result === 'correct').length,
      incorrect: results.filter((result) => result === 'incorrect').length,
      total: results.length
    });

    if (results.every((result) => result === 'correct')) {
      this.allCorrect.set(true);
      this.completed.emit();
    }
  }

  private clearResult(index: number): void {
    this.results.update((results) => results.map((r, i) => (i === index ? null : r)));
  }

  private resetState(exercise: ItemsExercise): void {
    this.answers.set(exercise.items.map(() => ''));
    this.selections.set(exercise.items.map(() => null));
    this.results.set(exercise.items.map(() => null));
    this.allCorrect.set(false);
    this.lastCheck.set(null);
  }
}
