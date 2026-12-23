import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { type LevelId, LEVELS } from '@o-servus/shared';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { UserLevelService } from '../../lexicon/user-level.service';

@Component({
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfilePage {
  protected readonly locale = inject(LocaleService);
  protected readonly userLevel = inject(UserLevelService);

  protected readonly levels = LEVELS;

  protected setLevel(level: LevelId): void {
    this.userLevel.setLevel(level);
  }
}
