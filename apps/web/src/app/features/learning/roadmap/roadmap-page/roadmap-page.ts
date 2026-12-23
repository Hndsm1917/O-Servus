import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  signal,
  viewChildren
} from '@angular/core';
import type {
  ExamNode,
  LevelView,
  NodeStatus,
  RoadmapSelection,
  TopicNode
} from '@o-servus/shared';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { RoadmapDetail } from '../roadmap-detail/roadmap-detail';
import { RoadmapService } from '../roadmap.service';

@Component({
  selector: 'app-roadmap-page',
  imports: [RoadmapDetail],
  templateUrl: './roadmap-page.html',
  styleUrl: './roadmap-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' }
})
export class RoadmapPage {
  private readonly roadmap = inject(RoadmapService);

  protected readonly locale = inject(LocaleService);
  protected readonly levels = this.roadmap.levels;
  protected readonly note = this.roadmap.note;

  protected readonly selected = signal<RoadmapSelection | null>(null);

  private readonly nodeButtons = viewChildren<ElementRef<HTMLElement>>('nodeButton');

  /** Узел, с которого открыли панель — чтобы вернуть на него фокус при закрытии. */
  private lastTriggerId: string | null = null;

  protected selectTopic(level: LevelView, topic: TopicNode): void {
    this.lastTriggerId = topic.id;
    this.selected.set({ kind: 'topic', level, topic });
  }

  protected selectExam(level: LevelView, exam: ExamNode): void {
    this.lastTriggerId = exam.id;
    this.selected.set({ kind: 'exam', level, exam });
  }

  protected close(): void {
    if (!this.selected()) return;

    const triggerId = this.lastTriggerId;
    this.selected.set(null);
    this.lastTriggerId = null;

    if (triggerId) {
      this.nodeButtons()
        .find((button) => button.nativeElement.dataset['nodeId'] === triggerId)
        ?.nativeElement.focus();
    }
  }

  protected isSelected(id: string): boolean {
    const selection = this.selected();
    if (!selection) return false;
    return selection.kind === 'topic' ? selection.topic.id === id : selection.exam.id === id;
  }

  protected statusLabel(status: NodeStatus): string {
    const t = this.locale.t().roadmap;
    switch (status) {
      case 'done':
        return t.statusDone;
      case 'in-progress':
        return t.statusInProgress;
      case 'available':
        return t.statusAvailable;
      case 'planned':
        return t.statusPlanned;
    }
  }
}
