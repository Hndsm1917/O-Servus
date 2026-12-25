import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  isUnlocked,
  type LevelId,
  LEVELS,
  type Lexeme,
  type LexemeKind,
  type PartOfSpeech
} from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { SectionTabs } from '../../layout/section-tabs/section-tabs';
import { deckLink } from '../../words/deck-link';
import { LexemeDetail } from '../lexeme-detail/lexeme-detail';
import { LexiconService } from '../lexicon.service';
import { UserLevelService } from '../user-level.service';

type LevelFilter = LevelId | 'all';

@Component({
  selector: 'app-lexicon-page',
  imports: [ContentLang, CourseEmpty, LexemeDetail, RouterLink, SectionTabs],
  templateUrl: './lexicon-page.html',
  styleUrl: './lexicon-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LexiconPage {
  private readonly lexicon = inject(LexiconService);

  protected readonly locale = inject(LocaleService);
  protected readonly userLevel = inject(UserLevelService);

  protected readonly kinds: LexemeKind[] = ['word', 'phrase'];

  protected readonly levelFilter = signal<LevelFilter>('all');
  protected readonly kind = signal<LexemeKind>('word');
  protected readonly selected = signal<Lexeme | null>(null);

  protected readonly loaded = this.lexicon.loaded;
  protected readonly failed = this.lexicon.failed;
  /** No words at all, so there is nothing to filter either. */
  protected readonly catalogEmpty = this.lexicon.empty;

  /** Only what the learner can open; the link next to them leads to the level itself. */
  protected readonly openLevels = computed(() =>
    LEVELS.filter((level) => isUnlocked(level, this.userLevel.level()))
  );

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

  /** Decks are cut by level and not by kind, so the button names what it opens. */
  protected readonly trainLink = computed(() => {
    const level = this.levelFilter();
    return deckLink(level === 'all' ? { kind: 'filter', id: 'all' } : { kind: 'level', id: level });
  });

  /** How many of each kind are unlocked — the tabs show it so empties explain themselves. */
  protected readonly countOf = computed(() => {
    const unlocked = this.lexicon.unlocked();
    return {
      word: unlocked.filter((lexeme) => lexeme.kind === 'word').length,
      phrase: unlocked.filter((lexeme) => lexeme.kind === 'phrase').length
    };
  });

  constructor() {
    this.lexicon.retry();
  }

  protected setLevelFilter(level: LevelFilter): void {
    this.levelFilter.set(level);
  }

  protected setKind(kind: LexemeKind): void {
    this.kind.set(kind);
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
