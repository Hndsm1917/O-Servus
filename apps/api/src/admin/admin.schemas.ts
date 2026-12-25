import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { LexemeDraft } from '@o-servus/shared';
import { z } from 'zod';

/**
 * One spelling for one text: "ü" can also arrive as "u" and a separate mark, and
 * pasted texts bring no-break and invisible characters. The word would look the
 * same and pass as a new one.
 */
const clean = (value: string): string => value.replace(/\p{Cf}/gu, '').normalize('NFC').replace(/\p{Zs}+/gu, ' ');

/** Single lines only. PostgreSQL would refuse U+0000 and half a surrogate pair later. */
const text = (max: number) =>
  z
    .string()
    .transform(clean)
    .pipe(
      z
        .string()
        .max(max)
        .regex(/^[^\p{Cc}\p{Cs}]*$/u, 'holds characters that are not text'),
    );
const optionalText = (max: number) => text(max).nullable();
/** Ends up in `src` on the site, so no other schemes. */
const mediaUrl = text(500)
  .pipe(z.url({ protocol: /^https$/, error: 'must be an https address' }))
  .nullable();

/** Every text may be empty: a draft is allowed to be incomplete, but not malformed. */
export const draftSchema: z.ZodType<LexemeDraft> = z.strictObject({
  kind: z.enum(['word', 'phrase']),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).nullable(),
  headword: text(120),
  partOfSpeech: z
    .enum([
      'noun',
      'verb',
      'adjective',
      'adverb',
      'pronoun',
      'preposition',
      'conjunction',
      'numeral',
      'particle',
      'interjection',
      'expression',
    ])
    .nullable(),
  translation: text(200),
  isAustrian: z.boolean(),
  standardVariant: optionalText(120),
  imageUrl: mediaUrl,
  audioUrl: mediaUrl,
  noun: z
    .strictObject({
      article: z.enum(['der', 'die', 'das']).nullable(),
      plural: optionalText(120),
      genitive: optionalText(120),
      noPlural: z.boolean(),
    })
    .optional(),
  verb: z
    .strictObject({
      auxiliary: z.enum(['haben', 'sein']).nullable(),
      separable: z.boolean(),
      irregular: z.boolean(),
      present: z.strictObject({
        ich: text(120),
        du: text(120),
        er: text(120),
        wir: text(120),
        ihr: text(120),
        sie: text(120),
      }),
      praeteritum: text(120),
      partizip2: text(120),
    })
    .optional(),
  adjective: z.strictObject({ comparative: optionalText(120), superlative: optionalText(120) }).optional(),
  examples: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/, 'is malformed'),
        text: text(500),
        translation: text(500),
        audioUrl: mediaUrl,
      }),
    )
    .max(20)
    .refine((examples) => new Set(examples.map(({ id }) => id)).size === examples.length, 'ids must differ'),
});

const version = z.int().min(0);

export const createSchema = z.strictObject({ content: draftSchema });
/** `version` is the one that was read together with the word. */
export const saveSchema = z.strictObject({ content: draftSchema, version });
export const versionSchema = z.strictObject({ version });
export const publishSchema = z.strictObject({ note: text(500).default('') });

/** Checks a body and says which field is wrong. */
export class BodyPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (parsed.success) return parsed.data;
    throw new BadRequestException(
      parsed.error.issues.map(({ path, message }) => `${path.join('.') || 'body'}: ${message}`),
    );
  }
}

/** A word id in a path. Whether the word exists is decided later (404). */
export class LexemeIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(value)) throw new BadRequestException('id is malformed');
    return value;
  }
}
