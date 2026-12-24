import type { Change, Lexeme, Unit } from '@o-servus/shared';

import { TEXTS } from '../../core/texts';
import { PERSONS } from '../words/word-options';

const { fields: FIELDS, yes, no } = TEXTS.release;

export interface FieldChange {
  label: string;
  before: string;
  after: string;
}

const join = (parts: (string | null | undefined)[], separator = ', '): string =>
  parts.filter(Boolean).join(separator);

function wordField(word: Lexeme, field: string): string {
  const { noun, verb, adjective } = word;
  switch (field as keyof Lexeme) {
    case 'noun':
      return noun ? join([noun.article, noun.plural ?? TEXTS.editor.noPlural, noun.genitive]) : '';
    case 'verb':
      return verb
        ? join([
            ...PERSONS.map((person) => verb.present[person]),
            verb.praeteritum,
            `${verb.auxiliary} ${verb.partizip2}`,
            verb.separable && TEXTS.editor.separable,
            verb.irregular && TEXTS.editor.irregular
          ].map((part) => part || null))
        : '';
    case 'adjective':
      return join([adjective?.comparative, adjective?.superlative]);
    case 'examples':
      return join(word.examples.map(({ text, translation }) => `${text} (${translation})`), ' ');
    case 'isAustrian':
      return word.isAustrian ? yes : no;
    case 'partOfSpeech':
      return word.partOfSpeech ? TEXTS.partsOfSpeech[word.partOfSpeech] : '';
    default:
      return plain(word[field as keyof Lexeme]);
  }
}

function unitField(unit: Unit, field: string): string {
  switch (field as keyof Unit) {
    case 'grammarSummary':
      return join(unit.grammarSummary.map(({ text }) => text), ' ');
    // The ids of the words would tell nobody anything.
    case 'wordIds':
      return String(unit.wordIds.length);
    default:
      return plain(unit[field as keyof Unit]);
  }
}

const plain = (value: unknown): string => (value === null || value === undefined ? '' : String(value));

function describe<T>({ before, after, fields }: Change<T>, show: (item: T, field: string) => string): FieldChange[] {
  return fields.map((field) => ({
    label: FIELDS[field as keyof typeof FIELDS] ?? field,
    before: show(before, field) || TEXTS.none,
    after: show(after, field) || TEXTS.none
  }));
}

export const describeWord = (change: Change<Lexeme>): FieldChange[] => describe(change, wordField);
export const describeUnit = (change: Change<Unit>): FieldChange[] => describe(change, unitField);
