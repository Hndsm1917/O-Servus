import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';

import { ScrollTo } from '../../../core/a11y/scroll-to.directive';
import { LocaleService } from '../../../core/i18n/locale.service';
import { Picture, type PictureName } from '../picture/picture';

/** The German half of a round; place, question and answers come from i18n, same order. */
interface Phrase {
  picture: PictureName;
  text: string;
  austrian: string;
  german: string;
  /** Where the right answer stands among the three. */
  position: 0 | 1 | 2;
}

const PHRASES: Phrase[] = [
  {
    picture: 'bag',
    text: 'Brauchen Sie ein Sackerl?',
    austrian: 'das Sackerl',
    german: 'die Tüte',
    position: 1
  },
  {
    picture: 'snack',
    text: 'Zeit für die Jause!',
    austrian: 'die Jause',
    german: 'die Zwischenmahlzeit',
    position: 0
  },
  {
    picture: 'tram',
    text: 'Baba, bis morgen!',
    austrian: 'Baba',
    german: 'Tschüss',
    position: 2
  }
];

/**
 * Three phrases from an ordinary day in Austria, one tap each: guess what was
 * said, then see the word. It shows what the product is about before a visitor
 * has read anything. Carries the learning surface, like the real exercises.
 */
@Component({
  selector: 'app-landing-quiz',
  imports: [Picture, ScrollTo],
  templateUrl: './landing-quiz.html',
  styleUrl: './landing-quiz.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' }
})
export class LandingQuiz {
  private readonly injector = inject(Injector);

  /** Takes focus when a state begins: its first control, or the closing message. */
  private readonly action = viewChild<ElementRef<HTMLElement>>('action');

  protected readonly locale = inject(LocaleService);
  protected readonly phrases = PHRASES;

  protected readonly index = signal(0);
  /** The place of the chosen option, not its text: the language may change meanwhile. */
  protected readonly picked = signal<number | null>(null);

  protected readonly round = computed(() => {
    const phrase = PHRASES[this.index()];
    const text = this.locale.t().landing.quiz.rounds[this.index()];
    if (!phrase || !text) return null;

    const options = [...text.wrong];
    options.splice(phrase.position, 0, text.answer);
    return { ...phrase, ...text, options };
  });

  protected readonly correct = computed(() => this.picked() === this.round()?.position);
  protected readonly isLast = computed(() => this.index() === PHRASES.length - 1);

  /** Focus moves on by itself, so a held Enter would click through the whole game. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  }

  protected pick(place: number): void {
    this.picked.set(place);
    this.focusAction();
  }

  protected next(): void {
    this.picked.set(null);
    this.index.update((index) => index + 1);
    this.focusAction();
  }

  protected restart(): void {
    this.picked.set(null);
    this.index.set(0);
    this.focusAction();
  }

  /** The pressed button is replaced by the next step, which would drop keyboard focus. */
  private focusAction(): void {
    afterNextRender(() => this.action()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector
    });
  }
}
