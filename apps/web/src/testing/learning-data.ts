import { HttpErrorResponse, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import type { EnvironmentProviders } from '@angular/core';
import type { Exercise, Lexeme, LexiconResponse, Roadmap, RoadmapTopic, Unit } from '@o-servus/shared';
import { NEVER, of, throwError } from 'rxjs';

const LEXEME: Lexeme = {
  id: 'tram',
  kind: 'word',
  level: 'A1',
  headword: 'Straßenbahn',
  partOfSpeech: 'noun',
  translation: 'tram',
  isAustrian: false,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  dayIds: [1],
  examples: [{ id: 'ex-1', text: 'Die Straßenbahn kommt.', translation: 'The tram is coming.', audioUrl: null }],
  noun: { article: 'die', plural: 'die Straßenbahnen', genitive: null }
};

const LEXICON: LexiconResponse = {
  locale: 'en',
  userLevel: 'A2',
  lexemes: [
    LEXEME,
    {
      ...LEXEME,
      id: 'bag',
      headword: 'Sackerl',
      translation: 'bag',
      isAustrian: true,
      standardVariant: 'Tüte',
      examples: [],
      noun: { article: 'das', plural: 'die Sackerl', genitive: null }
    }
  ]
};

const UNITS: Unit[] = [
  { id: 'day-1', day: 1, week: 1, title: 'First steps', grammarSummary: [], wordIds: ['tram', 'bag'] }
];

const EXERCISES: Exercise[] = [
  { id: 'e1', type: 'speaking', instructions: 'Say it', prompts: ['Servus!'], checklist: ['Loud'] }
];

const topic = (id: string, dayIds: number[]): RoadmapTopic => ({
  id,
  title: id,
  summary: 'Summary',
  skills: ['Skill'],
  dayIds
});

const ROADMAP: Roadmap = {
  note: 'Draft',
  levels: (['A1', 'A2'] as const).map((id) => ({
    id,
    title: `Level ${id}`,
    subtitle: 'Subtitle',
    goal: 'Goal',
    topics: [topic(`${id}-topic`, id === 'A1' ? [1] : [])],
    exam: { id: `${id}-exam`, title: 'Exam', description: '', modules: ['Lesen'], note: '', dayIds: [] }
  }))
};

/** As an answer: the request stays open. `whenStable` then waits forever, use `detectChanges`. */
export const NO_ANSWER_YET = Symbol('no answer yet');

/** Every answer by its address. */
export const FILES: Record<string, unknown> = {
  'data/lexicon.json': LEXICON,
  'data/units.json': UNITS,
  'data/exercises/day-1.json': EXERCISES,
  'data/roadmap.json': ROADMAP
};

/**
 * HttpClient that answers with two words, one unit and two levels. `files`
 * replaces or adds answers; `undefined` makes that request fail, a function is
 * asked anew on every request.
 */
export function provideLearningData(files: Record<string, unknown> = {}): EnvironmentProviders {
  const answers: Record<string, unknown> = { ...FILES, ...files };

  return provideHttpClient(
    withInterceptors([
      (request) => {
        const file = answers[request.url];
        const answer: unknown = typeof file === 'function' ? file() : file;
        if (answer === undefined) {
          return throwError(() => new HttpErrorResponse({ status: 404, url: request.url }));
        }
        return answer === NO_ANSWER_YET ? NEVER : of(new HttpResponse({ body: answer }));
      }
    ])
  );
}
