/**
 * Shapes for public/data/units.json and public/data/exercises/day-N.json —
 * see docs/exercises-architecture.md. Units will later come from a Notion
 * Units DB via a sync script; exercises from an AI generation script. Both
 * are hand-authored for the Day 15 prototype.
 */

export interface TheoryBlock {
  type: 'paragraph' | 'example';
  text: string;
}

export interface Unit {
  id: string;
  day: number;
  week: number;
  title: string;
  grammarSummary: TheoryBlock[];
  wordIds: string[];
}

interface ExerciseBase {
  id: string;
  instructions: string;
}

export interface TransformItem {
  stimulus: string;
  answer: string;
  accepted?: string[];
}

export interface GapFillItem {
  textBefore: string;
  textAfter: string;
  hint: string;
  answer: string;
  accepted?: string[];
}

export interface MultipleChoiceItem {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface TransformExercise extends ExerciseBase {
  type: 'transform';
  items: TransformItem[];
}

export interface GapFillExercise extends ExerciseBase {
  type: 'gap-fill';
  items: GapFillItem[];
}

export interface MultipleChoiceExercise extends ExerciseBase {
  type: 'multiple-choice';
  items: MultipleChoiceItem[];
}

export interface FreeProductionExercise extends ExerciseBase {
  type: 'free-production';
  minSentences: number;
  sampleAnswers: string[];
  checklist: string[];
}

export interface SpeakingExercise extends ExerciseBase {
  type: 'speaking';
  prompts: string[];
  checklist: string[];
}

export interface WordDrillExercise extends ExerciseBase {
  type: 'word-drill';
  mode: 'gender' | 'translation';
  /** Restrict the trainer pool to these words; omit for the whole base. */
  wordIds?: string[];
}

export type Exercise =
  | TransformExercise
  | GapFillExercise
  | MultipleChoiceExercise
  | FreeProductionExercise
  | SpeakingExercise
  | WordDrillExercise;
