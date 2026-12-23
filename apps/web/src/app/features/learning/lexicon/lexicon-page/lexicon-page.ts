import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  signal,
  viewChildren
} from '@angular/core';
import {
  isUnlocked,
  type LevelId,
  LEVELS,
  type Lexeme,
  type LexemeKind,
  type PartOfSpeech
} from '@o-servus/shared';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { LexemeDetail } from '../lexeme-detail/lexeme-detail';
import { LexiconService } from '../lexicon.service';
import { UserLevelService } from '../user-level.service';

type LevelFilter = LevelId | 'all';

@Component({
  selector: 'app-lexicon-page',
  imports: [LexemeDetail],
  templateUrl: './lexicon-page.html',
  styleUrl: './lexicon-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeDetail()' }
})
export class LexiconPage {
  private readonly lexicon = inject(LexiconService);

  protected readonly locale = inject(LocaleService);
  protected readonly userLevel = inject(UserLevelService);

  protected readonly levels = LEVELS;
  protected readonly kinds: LexemeKind[] = ['word', 'phrase'];

  protected readonly levelFilter = signal<LevelFilter>('all');
  protected readonly kind = signal<LexemeKind>('word');
  protected readonly selected = signal<Lexeme | null>(null);

  protected readonly loaded = this.lexicon.loaded;
  protected readonly countsByLevel = this.lexicon.countsByLevel;

  /** Everything unlocked, narrowed to the chosen tab and level. */
  protected readonly visible = computed(() => {
    const level = this.levelFilter();
    const kind = this.kind();

    return this.lexicon
      .unlocked()
      .filter((lexeme) => lexeme.kind === kind)
      .filter((lexeme) => level === 'all' || lexeme.level === level)
      .sort((a, b) => a.headword.localeCompare(b.headword, 'de'));
  });

  /** How many of each kind are unlocked — the tabs show it so empties explain themselves. */
  protected readonly countOf = computed(() => {
    const unlocked = this.lexicon.unlocked();
    return {
      word: unlocked.filter((lexeme) => lexeme.kind === 'word').length,
      phrase: unlocked.filter((lexeme) => lexeme.kind === 'phrase').length
    };
  });

  /** Id of the lexeme whose row opened the drawer, to return focus on close. */
  private lastTriggerId: string | null = null;

  protected isLocked(level: LevelId): boolean {
    return !isUnlocked(level, this.userLevel.level());
  }

  protected setLevelFilter(level: LevelFilter): void {
    this.levelFilter.set(level);
  }

  protected setKind(kind: LexemeKind): void {
    this.kind.set(kind);
  }

  private readonly rows = viewChildren<ElementRef<HTMLElement>>('lexemeRow');

  protected open(lexeme: Lexeme): void {
    this.lastTriggerId = lexeme.id;
    this.selected.set(lexeme);
  }

  protected closeDetail(): void {
    if (!this.selected()) return;

    const triggerId = this.lastTriggerId;
    this.selected.set(null);
    this.lastTriggerId = null;

    if (triggerId) {
      this.rows()
        .find((row) => row.nativeElement.dataset['lexemeId'] === triggerId)
        ?.nativeElement.focus();
    }
  }

  protected partOfSpeechLabel(part: PartOfSpeech | null): string {
    if (!part) return '';
    return this.locale.t().lexicon.partsOfSpeech[part];
  }

  /** Nouns are listed with their article, the way a dictionary lists them. */
  protected listedForm(lexeme: Lexeme): string {
    return lexeme.noun ? `${lexeme.noun.article} ${lexeme.headword}` : lexeme.headword;
  }
}
