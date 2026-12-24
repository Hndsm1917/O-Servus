import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { PageFocus } from './core/page-focus.service';
import { SystemTheme } from './core/system-theme.service';
import { TEXTS } from './core/texts';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  protected readonly texts = TEXTS.shell;
  protected readonly pageFocus = inject(PageFocus);

  constructor() {
    inject(SystemTheme);
  }
}
