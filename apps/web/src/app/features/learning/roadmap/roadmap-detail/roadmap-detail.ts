import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../../../core/i18n/locale.service';
import type { RoadmapSelection } from '../models/roadmap.model';

/**
 * Боковая панель с подробностями узла карты. Открывается по клику на тему
 * или экзамен; закрывается кнопкой, Esc (обработчик на странице) или кликом
 * по подложке.
 */
@Component({
  selector: 'app-roadmap-detail',
  imports: [RouterLink],
  templateUrl: './roadmap-detail.html',
  styleUrl: './roadmap-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'roadmap-detail',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'roadmap-detail-title',
    tabindex: '-1'
  }
})
export class RoadmapDetail {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly locale = inject(LocaleService);

  readonly selection = input.required<RoadmapSelection>();
  readonly closed = output<void>();

  protected readonly progress = computed(() => {
    const selection = this.selection();
    return selection.kind === 'topic' ? selection.topic.progress : selection.exam.progress;
  });

  constructor() {
    // Уводим фокус в панель, иначе клавиатура остаётся на карте позади.
    afterNextRender(() => this.host.nativeElement.focus());
  }
}
