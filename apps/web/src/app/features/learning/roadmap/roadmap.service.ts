import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, map, of, startWith, Subject, switchMap, throwError } from 'rxjs';
import type { ExamNode, LevelView, NodeProgress, Roadmap, TopicNode } from '@o-servus/shared';

import { UnitsProgressService } from '../units/units-progress.service';
import { UnitsService } from '../units/units.service';

interface DayEntry {
  title: string;
  exerciseIds: string[];
}

/**
 * Собирает карту уровней вместе с фактическим прогрессом.
 *
 * Карта знает только про дни (dayIds), а прогресс хранится по упражнениям,
 * поэтому нужен индекс «день → id упражнений». Он строится один раз при
 * загрузке; статусы пересчитываются реактивно при каждом изменении прогресса.
 *
 * Загрузка всех файлов упражнений разом оправдана размером данных (все
 * public/data — около 180 КБ статики). С появлением бэкенда это станет
 * одним запросом GET /api/roadmap.
 */
@Injectable({ providedIn: 'root' })
export class RoadmapService {
  private readonly http = inject(HttpClient);
  private readonly unitsService = inject(UnitsService);
  private readonly progress = inject(UnitsProgressService);

  private readonly retries = new Subject<void>();

  private readonly answer = toSignal(
    this.retries.pipe(
      startWith(undefined),
      // Null while it is asked for again: an old error says nothing about the new try.
      switchMap(() =>
        this.load().pipe(
          catchError(() => of('failed' as const)),
          startWith(null)
        )
      )
    ),
    { initialValue: null }
  );

  readonly failed = computed(() => this.answer() === 'failed');
  private readonly source = computed(() => {
    const answer = this.answer();
    return answer === 'failed' ? null : answer;
  });

  readonly loaded = computed(() => this.source() !== null);
  readonly note = computed(() => this.source()?.roadmap.note ?? '');

  readonly levels = computed<LevelView[]>(() => {
    const source = this.source();
    if (!source) return [];

    const completed = this.progress.completed();

    return source.roadmap.levels.map((level) => {
      const topics: TopicNode[] = level.topics.map((topic) => ({
        ...topic,
        progress: this.buildProgress(topic.dayIds, source.days, completed)
      }));

      const exam: ExamNode = {
        ...level.exam,
        progress: this.buildProgress(level.exam.dayIds, source.days, completed)
      };

      const doneTopics = topics.filter((t) => t.progress.status === 'done').length;

      return {
        ...level,
        topics,
        exam,
        doneTopics,
        percent: topics.length === 0 ? 0 : Math.round((doneTopics / topics.length) * 100)
      };
    });
  });

  /** Asks once more for what could not be loaded. */
  retry(): void {
    if (this.failed()) this.retries.next();
  }

  private load() {
    return forkJoin({
      roadmap: this.http.get<Roadmap>('data/roadmap.json'),
      units: this.unitsService.getUnits()
    }).pipe(
      switchMap(({ roadmap, units }) => {
        if (units.length === 0) {
          return of({ roadmap, days: new Map<number, DayEntry>() });
        }

        const perUnit = units.map((unit) =>
          this.unitsService.getExercises(unit.id).pipe(
            // A unit without exercises (404) is "coming soon", not a failure.
            catchError((error: unknown) =>
              error instanceof HttpErrorResponse && error.status === 404
                ? of([])
                : throwError(() => error)
            ),
            map(
              (exercises) =>
                [
                  unit.day,
                  { title: unit.title, exerciseIds: exercises.map((e) => e.id) }
                ] as const
            )
          )
        );

        return forkJoin(perUnit).pipe(
          map((entries) => ({ roadmap, days: new Map<number, DayEntry>(entries) }))
        );
      })
    );
  }

  private buildProgress(
    dayIds: number[],
    days: Map<number, DayEntry>,
    completed: ReadonlySet<string>
  ): NodeProgress {
    const known = dayIds
      .map((day) => ({ day, entry: days.get(day) }))
      .filter((item): item is { day: number; entry: DayEntry } => item.entry !== undefined);

    // Тема без материала: дни ещё не расписаны — это не «не начато», а «нет плана».
    if (known.length === 0) {
      return { status: 'planned', completedExercises: 0, totalExercises: 0, days: [] };
    }

    const dayViews = known.map(({ day, entry }) => ({
      day,
      title: entry.title,
      completed: entry.exerciseIds.filter((id) => completed.has(id)).length,
      total: entry.exerciseIds.length
    }));

    const completedExercises = dayViews.reduce((sum, d) => sum + d.completed, 0);
    const totalExercises = dayViews.reduce((sum, d) => sum + d.total, 0);

    let status: NodeProgress['status'] = 'available';
    if (totalExercises > 0 && completedExercises === totalExercises) status = 'done';
    else if (completedExercises > 0) status = 'in-progress';

    return { status, completedExercises, totalExercises, days: dayViews };
  }
}
