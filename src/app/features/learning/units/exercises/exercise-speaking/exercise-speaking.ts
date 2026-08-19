import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';

import { LocaleService } from '../../../../../core/i18n/locale.service';
import type { SpeakingExercise } from '../../models/unit.model';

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

  protected readonly checks = signal<boolean[]>([]);
  protected readonly done = signal(false);

  protected readonly allChecked = computed(
    () => this.checks().length > 0 && this.checks().every(Boolean)
  );

  constructor() {
    effect(() => {
      const exercise = this.exercise();
      untracked(() => {
        this.checks.set(exercise.checklist.map(() => false));
        this.done.set(false);
      });
    });
  }

  protected toggleCheck(index: number): void {
    if (this.done()) return;
    this.checks.update((checks) => checks.map((c, i) => (i === index ? !c : c)));
  }

  protected markDone(): void {
    if (!this.allChecked() || this.done()) return;

    this.done.set(true);
    this.completed.emit();
  }
}
