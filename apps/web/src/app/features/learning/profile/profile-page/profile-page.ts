import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { LEVELS, type LevelId } from '../../lexicon/models/lexeme.model';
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
