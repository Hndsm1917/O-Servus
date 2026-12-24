import type { ApiResponseOptions } from '@nestjs/swagger';

export type SchemaObject = NonNullable<Extract<ApiResponseOptions, { schema: unknown }>['schema']>;

/** Hand-written OpenAPI schemas; the TS models live in @o-servus/shared (type-only import). */
const nullableString = { type: 'string', nullable: true };

export const healthSchema: SchemaObject = {
  type: 'object',
  required: ['status', 'db'],
  properties: {
    status: { type: 'string', enum: ['ok', 'error'] },
    db: { type: 'string', enum: ['up', 'down'] },
  },
};

export const unitSchema: SchemaObject = {
  type: 'object',
  required: ['id', 'day', 'week', 'title', 'grammarSummary', 'wordIds'],
  properties: {
    id: { type: 'string', example: 'day-1' },
    day: { type: 'integer' },
    week: { type: 'integer' },
    title: { type: 'string' },
    grammarSummary: {
      type: 'array',
      items: {
        type: 'object',
        required: ['type', 'text'],
        properties: { type: { type: 'string', enum: ['paragraph', 'example'] }, text: { type: 'string' } },
      },
    },
    wordIds: { type: 'array', items: { type: 'string' } },
  },
};

export const exerciseSchema: SchemaObject = {
  type: 'object',
  description:
    'Discriminated by `type` (transform, gap-fill, multiple-choice, free-production, speaking, word-drill); the other fields depend on the type, see @o-servus/shared.',
  required: ['id', 'type', 'instructions'],
  additionalProperties: true,
  properties: {
    id: { type: 'string', example: 'day-1-speaking' },
    type: {
      type: 'string',
      enum: ['transform', 'gap-fill', 'multiple-choice', 'free-production', 'speaking', 'word-drill'],
    },
    instructions: { type: 'string' },
  },
};

export const lexemeSchema: SchemaObject = {
  type: 'object',
  required: [
    'id', 'kind', 'level', 'headword', 'partOfSpeech', 'translation', 'isAustrian',
    'standardVariant', 'imageUrl', 'audioUrl', 'dayIds', 'examples',
  ],
  properties: {
    id: { type: 'string' },
    kind: { type: 'string', enum: ['word', 'phrase'] },
    level: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1'] },
    headword: { type: 'string' },
    partOfSpeech: nullableString,
    translation: { type: 'string' },
    isAustrian: { type: 'boolean' },
    standardVariant: nullableString,
    imageUrl: nullableString,
    audioUrl: nullableString,
    dayIds: { type: 'array', items: { type: 'integer' } },
    noun: {
      type: 'object',
      properties: {
        article: { type: 'string', enum: ['der', 'die', 'das'] },
        plural: nullableString,
        genitive: nullableString,
      },
    },
    verb: { type: 'object', additionalProperties: true },
    adjective: {
      type: 'object',
      properties: { comparative: nullableString, superlative: nullableString },
    },
    examples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          text: { type: 'string' },
          translation: { type: 'string' },
          audioUrl: nullableString,
        },
      },
    },
  },
};

export const lexiconSchema: SchemaObject = {
  type: 'object',
  required: ['locale', 'userLevel', 'lexemes'],
  properties: {
    locale: { type: 'string', example: 'en', description: 'Locale actually served.' },
    userLevel: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1'] },
    lexemes: { type: 'array', items: lexemeSchema },
  },
};

export const errorSchema: SchemaObject = {
  type: 'object',
  properties: { statusCode: { type: 'integer' }, message: { type: 'string' } },
};
