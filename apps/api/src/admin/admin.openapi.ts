import { errorSchema, lexemeSchema, type SchemaObject, unitSchema } from '../common/openapi-schemas.js';

/** `LexemeDraft` from @o-servus/shared; admin.schemas.ts holds the exact limits. */
const draftSchema: SchemaObject = {
  type: 'object',
  description: 'The fields of a lexeme, any of which may still be empty; see LexemeDraft in @o-servus/shared.',
  additionalProperties: true,
};
const version: SchemaObject = { type: 'integer', minimum: 0, description: 'Version of the word that was read.' };

export const createBody: SchemaObject = { type: 'object', required: ['content'], properties: { content: draftSchema } };
export const saveBody: SchemaObject = {
  type: 'object',
  required: ['content', 'version'],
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

const blockedSchema: SchemaObject = {
  type: 'array',
  items: {
    type: 'object',
    required: ['id', 'headword', 'issues'],
    properties: {
      id: { type: 'string' },
      headword: { type: 'string' },
      issues: { type: 'array', items: issueSchema },
    },
  },
};

const errorWith = (properties: Record<string, SchemaObject>): SchemaObject => ({
  type: 'object',
  properties: { ...errorSchema.properties, ...properties },
});
export const incompleteErrorSchema = errorWith({ issues: { type: 'array', items: issueSchema } });
export const blockedErrorSchema = errorWith({ blocked: blockedSchema });
/** One line for each field of the body, a single text for an id. */
export const malformedErrorSchema = errorWith({
  message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
});

export const adminLexemeSchema: SchemaObject = {
  type: 'object',
  required: ['id', 'content', 'version', 'hasDraft', 'ready', 'dayIds', 'issues'],
  properties: {
    id: { type: 'string' },
    content: draftSchema,
    version,
    hasDraft: { type: 'boolean', description: '`content` is a draft, not the ready word.' },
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
    blocked: blockedSchema,
    drafts: { type: 'integer' },
  },
};
