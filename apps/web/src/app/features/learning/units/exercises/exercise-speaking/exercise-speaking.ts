import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import type { SpeakingExercise } from '@o-servus/shared';

import { LocaleService } from '../../../../../core/i18n/locale.service';

/**
 * Speaking task: German sentence prompts to say out loud plus a self-check
 * list. Speech can't be verified offline, so completion is gated on the
 * learner ticking every checklist item (speech recognition is a possible
 * stage-2 upgrade via the Web Speech API).
 */
@Component({
  selector: 'app-exercise-speaking',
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

  protected readonly allChecked = computed(
    () => this.checks().length > 0 && this.checks().every(Boolean)
  );

  constructor() {
    effect(() => {
      const exercise = this.exercise();
      untracked(() => {
        this.checks.set(exercise.checklist.map(() => false));
        this.finished.set(false);
      });
    });

    let wasDone = false;
    effect(() => {
      const done = this.done();
      untracked(() => {
        if (wasDone && !done) {
          this.checks.set(this.exercise().checklist.map(() => false));
          this.finished.set(false);
        }
        wasDone = done;
      });
    });
  }

  protected toggleCheck(index: number): void {
    if (this.finished()) return;
    this.checks.update((checks) => checks.map((c, i) => (i === index ? !c : c)));
  }

  protected markDone(): void {
    if (!this.allChecked() || this.finished()) return;

    this.finished.set(true);
    this.completed.emit();
  }
}
