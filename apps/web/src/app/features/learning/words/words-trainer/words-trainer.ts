import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked
} from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { isEligible, type TrainerMode } from '../models/deck.model';
import type { Word, WordGender } from '../models/word.model';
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
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordsTrainer {
  private readonly index = inject(WordIndexService);
  private readonly progress = inject(WordsProgressService);

  protected readonly locale = inject(LocaleService);

  /** Restrict the pool to these word ids — a deck, or a unit's word drill. */
  readonly wordIds = input<string[] | null>(null);
  /** Lock the trainer to one mode and hide the mode switcher. */
  readonly fixedMode = input<TrainerMode | null>(null);
  /** Mode chosen outside the trainer (on the deck picker). */
  readonly initialMode = input<TrainerMode | null>(null);

  protected readonly genders: WordGender[] = ['der', 'die', 'das'];
  protected readonly umlauts = ['ä', 'ö', 'ü', 'ß'];

  private readonly selectedMode = signal<TrainerMode>('translation');
  protected readonly mode = computed(() => this.fixedMode() ?? this.selectedMode());

  protected readonly currentWord = signal<Word | null>(null);
  protected readonly revealed = signal(false);
  protected readonly lastAnswerCorrect = signal<boolean | null>(null);
  protected readonly score = signal({ correct: 0, total: 0 });
  protected readonly pluralGuess = signal('');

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

  protected readonly availableWords = computed(() => {
    const known = this.progress.known(this.mode())();
    return this.wordsForMode().filter((word) => !known.has(word.id));
  });

  constructor() {
    // A mode picked on the deck picker seeds the session; the switcher inside
    // the trainer stays free to change it afterwards.
    effect(() => {
      const initial = this.initialMode();
      if (initial) untracked(() => this.selectedMode.set(initial));
    });

    // Re-pick whenever the word pool loads/narrows or the mode switches.
    // Marking a word known is a deliberate advance (next()/markSelf()), so
    // it's intentionally not tracked here — only data/mode changes are.
    effect(() => {
      this.wordPool();
      this.mode();
      untracked(() => this.pickNext());
    });
  }

  protected setMode(mode: TrainerMode): void {
    this.selectedMode.set(mode);
  }

  protected reveal(): void {
    this.revealed.set(true);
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
    if (!guess.trim()) return;

    this.settle(word, normalisePlural(guess) === normalisePlural(word.plural ?? ''));
  }

  protected appendUmlaut(char: string): void {
    this.pluralGuess.update((value) => value + char);
  }

  protected onPluralInput(value: string): void {
    this.pluralGuess.set(value);
  }

  protected markSelf(correct: boolean): void {
    const word = this.currentWord();
    this.recordScore(correct);

    if (word) this.recordAnswer(word, correct);

    this.next();
  }

  protected next(): void {
    this.pickNext();
  }

  protected resetProgress(): void {
    this.progress.reset(this.mode());
    this.pickNext();
  }

  /** Records a checked answer and holds the card so the user sees the result. */
  private settle(word: Word, correct: boolean): void {
    this.lastAnswerCorrect.set(correct);
    this.revealed.set(true);
    this.recordScore(correct);
    this.recordAnswer(word, correct);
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
    this.revealed.set(false);
    this.lastAnswerCorrect.set(null);
    this.pluralGuess.set('');
  }

  private recordScore(correct: boolean): void {
    const score = this.score();
    this.score.set({ correct: score.correct + (correct ? 1 : 0), total: score.total + 1 });
  }
}
