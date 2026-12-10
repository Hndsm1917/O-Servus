import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';

import { LocaleService } from '../../../../../core/i18n/locale.service';
import type { FreeProductionExercise } from '../../models/unit.model';

/**
 * Free written production (e.g. "build 6 Perfekt sentences about your day").
 * No automatic grading in the offline MVP — the learner writes, compares
 * against sample answers and a self-check list, then marks the exercise
 * done once enough sentences are written. AI grading is a stage-2 feature
 * (needs a backend); see docs/exercises-architecture.md.
 */
@Component({
  selector: 'app-exercise-free-production',
  templateUrl: './exercise-free-production.html',
  styleUrl: './exercise-free-production.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExerciseFreeProduction {
  protected readonly locale = inject(LocaleService);

  readonly exercise = input.required<FreeProductionExercise>();
  readonly completed = output<void>();

  protected readonly text = signal('');
  protected readonly samplesShown = signal(false);
  protected readonly done = signal(false);

  protected readonly sentenceCount = computed(
    () => this.text().split('\n').filter((line) => line.trim().length > 0).length
  );

  protected readonly enoughSentences = computed(
    () => this.sentenceCount() >= this.exercise().minSentences
  );

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }

  protected toggleSamples(): void {
    this.samplesShown.update((shown) => !shown);
  }

  protected markDone(): void {
    if (!this.enoughSentences() || this.done()) return;

    this.done.set(true);
    this.completed.emit();
  }
}
