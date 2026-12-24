import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../../core/i18n/locale.service';
import { Drawer } from '../../learning/layout/drawer/drawer';
import { KitSection } from '../kit-section/kit-section';
import { DemoTask } from '../../landing/demo-task/demo-task';

const TASKS_TOTAL = 5;

@Component({
  selector: 'app-kit-learning',
  imports: [KitSection, DemoTask, Drawer, RouterLink],
  templateUrl: './kit-learning.html',
  styleUrl: './kit-learning.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitLearning {
  protected readonly locale = inject(LocaleService);

  protected readonly total = TASKS_TOTAL;
  protected readonly done = signal(2);
  protected readonly genders = ['der', 'die', 'das'];
  protected readonly drawerOpen = signal(false);

  protected onSolved(): void {
    this.done.update((done) => Math.min(done + 1, TASKS_TOTAL));
  }
}
