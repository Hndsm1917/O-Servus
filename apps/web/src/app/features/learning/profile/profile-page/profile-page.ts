import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { type LevelId, LEVELS } from '@o-servus/shared';

import { LanguageSwitcher } from '../../../../core/i18n/language-switcher/language-switcher';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { ThemeService } from '../../../../core/theme/theme.service';
import { UserLevelService } from '../../lexicon/user-level.service';

@Component({
  selector: 'app-profile-page',
  imports: [LanguageSwitcher],
  templateUrl: './profile-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfilePage {
  protected readonly locale = inject(LocaleService);
  protected readonly theme = inject(ThemeService);
  protected readonly userLevel = inject(UserLevelService);

  protected readonly levels = LEVELS;

  protected setLevel(level: LevelId): void {
    this.userLevel.setLevel(level);
  }
}
