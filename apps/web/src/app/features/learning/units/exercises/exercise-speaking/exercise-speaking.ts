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
import type { SpeakingExercise } from '@o-servus/shared';

import { FocusOnRender } from '../../../../../core/a11y/focus-on-render.directive';
import { ContentLang } from '../../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../../core/i18n/locale.service';

/**
 * Speaking task: German sentence prompts to say out loud plus a self-check
 * list. Speech can't be verified offline, so completion is gated on the
 * learner ticking every checklist item (speech recognition is a possible
 * stage-2 upgrade via the Web Speech API).
 */
@Component({
  selector: 'app-exercise-speaking',
  imports: [ContentLang, FocusOnRender],
  templateUrl: './exercise-speaking.html',
  styleUrl: './exercise-speaking.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExerciseSpeaking {
  protected readonly locale = inject(LocaleService);

  readonly exercise = input.required<SpeakingExercise>();
  readonly completed = output<void>();
  /** Persisted completion state; a true -> false flip (day reset) resets the runner. */
  readonly done = input(false);

  protected readonly checks = signal<boolean[]>([]);
  protected readonly finished = signal(false);
  /** Presses of "Done" made too early: the button says what is missing instead of being off. */
  protected readonly tooEarly = signal(0);

  protected readonly allChecked = computed(
    () => this.checks().length > 0 && this.checks().every(Boolean)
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

  protected toggleCheck(index: number): void {
    if (this.finished()) return;
    this.tooEarly.set(0);
    this.checks.update((checks) => checks.map((c, i) => (i === index ? !c : c)));
  }

  protected markDone(): void {
    if (this.finished()) return;
    if (!this.allChecked()) {
      this.tooEarly.update((presses) => presses + 1);
      return;
    }

    this.finished.set(true);
    this.completed.emit();
  }

  private resetState(exercise: SpeakingExercise): void {
    this.checks.set(exercise.checklist.map(() => false));
    this.finished.set(false);
    this.tooEarly.set(0);
  }
}
