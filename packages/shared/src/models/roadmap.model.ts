/**
 * Карта уровней A1–C1 (public/data/roadmap.json).
 *
 * Узел карты — ТЕМА (единица знания), а не день. Дни из units.json
 * привязываются к теме через dayIds: одна тема может закрываться несколькими
 * днями, а для уровней выше A1 дни ещё не расписаны, и список пуст.
 * Прогресс темы выводится из прогресса её дней — см. RoadmapService.
 */

export type LevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/** Порядок вывода тем в UI: пройдено → в работе → доступно → материала нет. */
export type NodeStatus = 'done' | 'in-progress' | 'available' | 'planned';

export interface RoadmapTopic {
  id: string;
  title: string;
  summary: string;
  skills: string[];
  dayIds: number[];
}

export interface RoadmapExam {
  id: string;
  title: string;
  description: string;
  modules: string[];
  note: string;
  dayIds: number[];
}

export interface RoadmapLevel {
  id: LevelId;
  title: string;
  subtitle: string;
  goal: string;
  topics: RoadmapTopic[];
  exam: RoadmapExam;
}

export interface Roadmap {
  note: string;
  levels: RoadmapLevel[];
}

/** Прогресс по набору дней: сколько упражнений закрыто из скольких. */
export interface NodeProgress {
  status: NodeStatus;
  completedExercises: number;
  totalExercises: number;
  /** Дни, реально существующие в units.json (могут отсутствовать в черновике карты). */
  days: { day: number; title: string; completed: number; total: number }[];
}

export interface TopicNode extends RoadmapTopic {
  progress: NodeProgress;
}

export interface ExamNode extends RoadmapExam {
  progress: NodeProgress;
}

export interface LevelView extends Omit<RoadmapLevel, 'topics' | 'exam'> {
  topics: TopicNode[];
  exam: ExamNode;
  /** Доля закрытых тем уровня, 0–100 — для полосы прогресса на подложке. */
  percent: number;
  doneTopics: number;
}

/** Что открыто в панели деталей: тема или экзамен уровня. */
export type RoadmapSelection =
  | { kind: 'topic'; level: LevelView; topic: TopicNode }
  | { kind: 'exam'; level: LevelView; exam: ExamNode };
