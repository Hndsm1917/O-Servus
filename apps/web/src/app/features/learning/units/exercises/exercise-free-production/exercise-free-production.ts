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
import type { FreeProductionExercise } from '@o-servus/shared';

import { FocusOnRender } from '../../../../../core/a11y/focus-on-render.directive';
import { ContentLang } from '../../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../../core/i18n/locale.service';

/**
 * Free written production (e.g. "build 6 Perfekt sentences about your day").
 * No automatic grading in the offline MVP — the learner writes, compares
 * against sample answers and a self-check list, then marks the exercise
 * done once enough sentences are written. AI grading is a stage-2 feature
 * (needs a backend); see docs/exercises-architecture.md.
 */
@Component({
  selector: 'app-exercise-free-production',
  imports: [ContentLang, FocusOnRender],
  templateUrl: './exercise-free-production.html',
  styleUrl: './exercise-free-production.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExerciseFreeProduction {
  protected readonly locale = inject(LocaleService);

  readonly exercise = input.required<FreeProductionExercise>();
  readonly completed = output<void>();
  /** Persisted completion state; a true -> false flip (day reset) resets the runner. */
  readonly done = input(false);

  protected readonly text = signal('');
  protected readonly samplesShown = signal(false);
  protected readonly finished = signal(false);
  /** Presses of "Done" made too early: the button says what is missing instead of being off. */
  protected readonly tooEarly = signal(0);

  protected readonly sentenceCount = computed(
    () => this.text().split('\n').filter((line) => line.trim().length > 0).length
  );

  protected readonly enoughSentences = computed(
    () => this.sentenceCount() >= this.exercise().minSentences
  );

  constructor() {
    let wasDone = false;
    effect(() => {
      const done = this.done();
      untracked(() => {
        if (wasDone && !done) {
          this.text.set('');
          this.samplesShown.set(false);
          this.finished.set(false);
          this.tooEarly.set(0);
        }
        wasDone = done;
      });
    });
  }

  protected setText(value: string): void {
    this.text.set(value);
    if (this.enoughSentences()) this.tooEarly.set(0);
  }

  protected toggleSamples(): void {
    this.samplesShown.update((shown) => !shown);
  }

  protected markDone(): void {
    if (this.finished()) return;
    if (!this.enoughSentences()) {
      this.tooEarly.update((presses) => presses + 1);
      return;
    }

    this.finished.set(true);
    this.completed.emit();
  }
}
