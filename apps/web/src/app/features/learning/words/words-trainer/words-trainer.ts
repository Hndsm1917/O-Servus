import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  model,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import {
  isEligible,
  isOwnWord,
  TRAINER_MODES,
  type TrainerMode,
  type Word,
  type WordGender
} from '@o-servus/shared';

import { CONTENT_LANG } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { WordIndexService } from '../word-index.service';
import { WordsProgressService } from '../words-progress.service';

/**
 * Umlauts are the friction point on a non-German keyboard, so "Baeume" is
 * accepted for "Bäume" — the standard substitution German itself uses when
 * umlauts aren't available. Articles are optional ("die Tage" and "Tage" both
 * count) and case is ignored, since the canonical form is shown right after.
 */
export function normalisePlural(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^(der|die|das)\s+/, '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ');
}

@Component({
  selector: 'app-words-trainer',
  templateUrl: './words-trainer.html',
  styleUrl: './words-trainer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' }
})
export class WordsTrainer {
  private readonly index = inject(WordIndexService);
  private readonly progress = inject(WordsProgressService);
  private readonly injector = inject(Injector);

  /** Takes focus when a state begins: its first control, or the closing message. */
  private readonly action = viewChild<ElementRef<HTMLElement>>('action');
  /** The question, or the end of the session. */
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  protected readonly locale = inject(LocaleService);

  /** Restrict the pool to these word ids — a deck, or a unit's word drill. */
  readonly wordIds = input<string[] | null>(null);
  /** Lock the trainer to one mode and hide the mode switcher. */
  readonly fixedMode = input<TrainerMode | null>(null);
  /** Said instead of "no words fit this mode", where the page knows better. */
  readonly emptyNote = input<string | null>(null);
  /** The mode chosen with the switcher. Two-way: which words are hard depends on it. */
  readonly selectedMode = model<TrainerMode>('translation');

  protected readonly modes = TRAINER_MODES;
  protected readonly genders: WordGender[] = ['der', 'die', 'das'];
  protected readonly umlauts = ['ä', 'ö', 'ü', 'ß'];

  protected readonly mode = computed(() => this.fixedMode() ?? this.selectedMode());

  protected readonly currentWord = signal<Word | null>(null);
  protected readonly revealed = signal(false);
  protected readonly lastAnswerCorrect = signal<boolean | null>(null);
  protected readonly score = signal({ correct: 0, total: 0 });
  protected readonly pluralGuess = signal('');
  /** The mode the card was drawn for. */
  private readonly cardMode = signal<TrainerMode | null>(null);
  /** Presses of "Check" on an empty field: say so instead of disabling the button. */
  protected readonly missingAnswer = signal(0);

  protected readonly allWords = this.index.all;

  private readonly wordPool = computed(() => {
    const ids = this.wordIds();
    if (ids === null) return this.allWords();

    return this.index.resolve(ids);
  });

  private readonly wordsForMode = computed(() =>
    this.wordPool().filter((word) => isEligible(word, this.mode()))
  );

  protected readonly totalCount = computed(() => this.wordsForMode().length);

  /** Everything to do today: words that are new, answered wrong, or to be repeated. */
  protected readonly availableWords = computed(() => {
    const resting = this.progress.resting(this.mode())();
    return this.wordsForMode().filter((word) => !resting.has(word.id));
  });
  private readonly hasWork = computed(() => this.availableWords().length > 0);

  /** "tomorrow", "in 3 days": when the first word of this deck comes back. */
  protected readonly comesBack = computed(() => {
    const days = this.progress.daysToNext(this.mode(), this.wordsForMode());
    return days === null ? null : this.locale.inDays(days);
  });

  constructor() {
    // Re-pick whenever the word pool loads/narrows or the mode switches.
    // Marking a word known is a deliberate advance (next()/markSelf()), so
    // it's intentionally not tracked here — only data/mode changes are.
    // A list can change at any moment, in the drawer or in another tab. As long
    // as it still has this word, the card stays, and so does a half-typed answer.
    // An answered card stays in any case: its result has to be read first.
    effect(() => {
      const words = this.wordsForMode();
      const mode = this.mode();
      // After the last card: overnight, or in another tab, there is something to do again.
      this.hasWork();
      untracked(() => {
        const shown = words.find((word) => word.id === this.currentWord()?.id);
        const answered = this.lastAnswerCorrect() !== null;
        if (this.cardMode() === mode && (shown || answered)) {
          if (shown) this.currentWord.set(shown);
          return;
        }
        // Overnight nobody pressed anything: the focus must not get lost with the old card.
        const hadFocus = this.card()?.nativeElement.contains(document.activeElement);
        this.pickNext();
        if (hadFocus) this.focusAction();
      });
    });
  }

  /**
   * Focus moves to the next button by itself, so a held Enter would press its way
   * through the whole deck and mark every word as known. One press, one step.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  }

  protected setMode(mode: TrainerMode): void {
    this.selectedMode.set(mode);
  }

  /** Learners translate their own words into a language only they know. */
  protected translationLang(word: Word): string | null {
    return isOwnWord(word.id) ? null : CONTENT_LANG;
  }

  protected modeLabel(mode: TrainerMode): string {
    const t = this.locale.t().wordsTrainer;
    switch (mode) {
      case 'translation':
        return t.modeTranslation;
      case 'gender':
        return t.modeGender;
      case 'plural':
        return t.modePlural;
    }
  }

  protected reveal(): void {
    this.revealed.set(true);
    this.focusAction();
  }

  protected guessGender(guess: WordGender): void {
    const word = this.currentWord();
    if (!word || this.revealed()) return;

    this.settle(word, guess === word.gender);
  }

  protected checkPlural(): void {
    const word = this.currentWord();
    if (!word || this.revealed()) return;

    const guess = this.pluralGuess();
    if (!guess.trim()) {
      this.missingAnswer.update((presses) => presses + 1);
      return;
    }

    this.settle(word, normalisePlural(guess) === normalisePlural(word.plural ?? ''));
  }

  protected appendUmlaut(char: string): void {
    this.onPluralInput(this.pluralGuess() + char);
  }

  protected onPluralInput(value: string): void {
    this.pluralGuess.set(value);
    this.missingAnswer.set(0);
  }

  protected markSelf(correct: boolean): void {
    const word = this.currentWord();
    this.recordScore(correct);

    if (word) this.recordAnswer(word, correct);

    this.next();
  }

  protected next(): void {
    this.pickNext();
    this.focusAction();
  }

  protected resetProgress(): void {
    this.progress.reset(this.mode(), this.wordsForMode().map(({ id }) => id));
    this.next();
  }

  /** Records a checked answer and holds the card so the user sees the result. */
  private settle(word: Word, correct: boolean): void {
    this.lastAnswerCorrect.set(correct);
    this.revealed.set(true);
    this.recordScore(correct);
    this.recordAnswer(word, correct);
    this.focusAction();
  }

  /** The pressed button is replaced by the next step, which would drop keyboard focus. */
  private focusAction(): void {
    afterNextRender(() => this.action()?.nativeElement.focus(), { injector: this.injector });
  }

  private recordAnswer(word: Word, correct: boolean): void {
    if (correct) {
      this.progress.markKnown(this.mode(), word.id);
    } else {
      this.progress.markMissed(this.mode(), word.id);
    }
  }

  private pickNext(): void {
    const pool = this.availableWords();
    const current = this.currentWord();

    let candidate = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (candidate && pool.length > 1 && candidate.id === current?.id) {
      candidate = pool[Math.floor(Math.random() * pool.length)];
    }

    this.currentWord.set(candidate);
    this.cardMode.set(this.mode());
    this.revealed.set(false);
    this.lastAnswerCorrect.set(null);
    this.pluralGuess.set('');
    this.missingAnswer.set(0);
  }

  private recordScore(correct: boolean): void {
    const score = this.score();
    this.score.set({ correct: score.correct + (correct ? 1 : 0), total: score.total + 1 });
  }
}
