import { lexemeSchema, type SchemaObject, unitSchema } from '../common/openapi-schemas.js';

/** `LexemeDraft` from @o-servus/shared; admin.schemas.ts holds the exact limits. */
const draftSchema: SchemaObject = {
  type: 'object',
  description: 'The fields of a lexeme, any of which may still be empty; see LexemeDraft in @o-servus/shared.',
  additionalProperties: true,
};
const version: SchemaObject = { type: 'integer', nullable: true, description: 'Version of the draft that was read.' };

export const contentBody: SchemaObject = {
  type: 'object',
  required: ['content'],
  properties: { content: draftSchema, version },
};
export const versionBody: SchemaObject = { type: 'object', required: ['version'], properties: { version } };
export const noteBody: SchemaObject = { type: 'object', properties: { note: { type: 'string' } } };

const issueSchema: SchemaObject = {
  type: 'object',
  required: ['code', 'severity'],
  properties: {
    code: { type: 'string', example: 'example-missing' },
    severity: { type: 'string', enum: ['error', 'warning'] },
    lexemeId: { type: 'string', description: 'The word that is already there, for `duplicate`.' },
  },
};

export const adminLexemeSchema: SchemaObject = {
  type: 'object',
  required: ['id', 'content', 'draftVersion', 'ready', 'dayIds', 'issues'],
  properties: {
    id: { type: 'string' },
    content: draftSchema,
    draftVersion: { type: 'integer', nullable: true },
    ready: { type: 'boolean' },
    dayIds: { type: 'array', items: { type: 'integer' } },
    issues: { type: 'array', items: issueSchema },
  },
};

export const releaseSchema: SchemaObject = {
  type: 'object',
  required: ['id', 'note', 'createdAt', 'current', 'lexemes', 'units'],
  properties: {
    id: { type: 'integer' },
    note: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
    current: { type: 'boolean' },
    lexemes: { type: 'integer' },
    units: { type: 'integer' },
  },
};

const changeSet = (item: SchemaObject): SchemaObject => ({
  type: 'object',
  required: ['added', 'changed', 'removed'],
  properties: {
    added: { type: 'array', items: item },
    changed: {
      type: 'array',
      items: {
        type: 'object',
        properties: { before: item, after: item, fields: { type: 'array', items: { type: 'string' } } },
      },
    },
    removed: { type: 'array', items: item },
  },
});

export const previewSchema: SchemaObject = {
  type: 'object',
  required: ['lexemes', 'units', 'blocked', 'drafts'],
  properties: {
    lexemes: changeSet(lexemeSchema),
    units: changeSet(unitSchema),
    blocked: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          headword: { type: 'string' },
          issues: { type: 'array', items: issueSchema },
        },
      },
    },
    drafts: { type: 'integer' },
  },
};
