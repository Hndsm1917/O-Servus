import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';

type Verdict = 'correct' | 'incorrect' | 'empty';

/** First item of the multiple-choice exercise in exercises/day-11.json. */
const TASK = {
  before: 'Ich fahre mit',
  after: 'Bus.',
  options: ['dem', 'den', 'der'],
  answer: 'dem'
};

/**
 * A live exercise built from .choices, .notice and .btn. Carries its own
 * learning surface, so it can also stand on the landing's stage.
 */
@Component({
  selector: 'app-demo-task',
  templateUrl: './demo-task.html',
  styleUrl: './demo-task.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DemoTask {
  private readonly action = viewChild.required<ElementRef<HTMLElement>>('action');

  protected readonly locale = inject(LocaleService);

  /** Separates the radio groups when the task is on the page twice. */
  readonly name = input.required<string>();
  readonly solved = output<void>();

  protected readonly task = TASK;
  protected readonly selected = signal<string | null>(null);
  protected readonly verdict = signal<Verdict | null>(null);
  protected readonly sentence = computed(
    () => `${TASK.before} ${this.selected() ?? '___'} ${TASK.after}`
  );

  protected readonly judged = computed(
    () => this.verdict() === 'correct' || this.verdict() === 'incorrect'
  );

  protected select(option: string): void {
    this.selected.set(option);
    this.verdict.set(null);
  }

  /**
   * Checks the answer; after a verdict, opens the same question again. The
   * button is never disabled: pressed too early, it says what is missing.
   */
  protected submit(): void {
    if (this.judged()) {
      this.verdict.set(null);
      return;
    }
    if (this.selected() === null) {
      this.verdict.set('empty');
      return;
    }

    const correct = this.selected() === TASK.answer;
    this.verdict.set(correct ? 'correct' : 'incorrect');
    // Enter on an option also submits, and a verdict disables the options:
    // move on to the button before focus is lost with them.
    this.action().nativeElement.focus();
    if (correct) this.solved.emit();
  }
}
