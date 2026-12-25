/** Days until a word comes back, by the number of right answers in a row. */
export const STEPS = [1, 3, 7, 14, 30] as const;

/** Night shifts learn after midnight too: until this hour it is still the day before. */
const DAY_STARTS_AT = 4;

/** When a word is asked again. One for every word and mode that was answered. */
export interface Repetition {
  /** Right answers in a row, 0 after a mistake. */
  step: number;
  /** The learning day from which on it is asked again, `YYYY-MM-DD`. */
  due: string;
}

/** By the id of the word. */
export type Repetitions = ReadonlyMap<string, Repetition>;

/** The day the learner would call today, in local time. */
export function learningDay(now = new Date()): string {
  return format(new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() - DAY_STARTS_AT));
}

export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return format(new Date(year, month - 1, date + days));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Nothing to do for this word today. A mistake never rests: it is asked until it was right. */
export function rests({ step, due }: Repetition, today: string): boolean {
  if (step === 0 || due <= today) return false;
  // Further away than its step allows: the clock was wrong when it was answered.
  // One day more is fine, a journey to the west can take the learner back to yesterday.
  return due <= addDays(today, STEPS[step - 1] + 1);
}

/**
 * What an answer changes. A mistake starts from the beginning and keeps the word
 * in today's session; the right answer after it brings the word back tomorrow.
 */
export function answered(before: Repetition | undefined, right: boolean, today: string): Repetition {
  if (!right) return { step: 0, due: today };
  // Learned a moment ago in another deck or tab: one day is one step.
  if (before && rests(before, today)) return before;

  const step = Math.min((before?.step ?? 0) + 1, STEPS.length);
  return { step, due: addDays(today, STEPS[step - 1]) };
}

/** Stored as an object, so that every entry can be read without the others. */
export const repetitionsCodec = {
  parse: (raw: string): Repetitions | undefined => {
    const stored: unknown = JSON.parse(raw);
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return undefined;
    return new Map(Object.entries(stored).filter((entry): entry is [string, Repetition] => isRepetition(entry[1])));
  },
  serialize: (value: Repetitions): string => JSON.stringify(Object.fromEntries(value))
};

function isRepetition(value: unknown): value is Repetition {
  if (typeof value !== 'object' || value === null) return false;

  const { step, due } = value as Partial<Repetition>;
  return (
    Number.isInteger(step) &&
    step! >= 0 &&
    step! <= STEPS.length &&
    typeof due === 'string' &&
    // Turns "2026-02-31" into another day and "soon" into no day at all.
    addDays(due, 0) === due
  );
}

function format(date: Date): string {
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
