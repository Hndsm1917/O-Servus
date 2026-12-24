import type { Lexeme, LexemeDraft } from '@o-servus/shared';
import { isVerbEmpty } from './lexeme-rules.js';

const textOrNull = (text: string | null | undefined): string | null => text?.trim() || null;

/** A ready word opened for editing. */
export function toDraft(lexeme: Lexeme): LexemeDraft {
  const { id, dayIds, noun, ...content } = lexeme;
  void id;
  void dayIds;
  return noun ? { ...content, noun: { ...noun, noPlural: noun.plural === null } } : content;
}

/**
 * A draft that has passed the rules, as the site will read it. Forms that do
 * not belong to the part of speech are left behind here: they stay in the draft
 * while the editor is still choosing.
 */
export function toLexeme(id: string, draft: LexemeDraft, dayIds: number[]): Lexeme {
  const { level, partOfSpeech, noun, verb, adjective } = draft;
  if (!level || !partOfSpeech) throw new Error(`Draft "${id}" was not checked before it became ready`);

  const lexeme: Lexeme = {
    id,
    kind: draft.kind,
    level,
    headword: draft.headword.trim(),
    partOfSpeech,
    translation: draft.translation.trim(),
    isAustrian: draft.isAustrian,
    standardVariant: textOrNull(draft.standardVariant),
    imageUrl: textOrNull(draft.imageUrl),
    audioUrl: textOrNull(draft.audioUrl),
    dayIds,
    examples: draft.examples.map((example) => ({
      id: example.id,
      text: example.text.trim(),
      translation: example.translation.trim(),
      audioUrl: textOrNull(example.audioUrl),
    })),
  };

  if (partOfSpeech === 'noun' && noun?.article) {
    lexeme.noun = {
      article: noun.article,
      plural: textOrNull(noun.plural),
      genitive: textOrNull(noun.genitive),
    };
  }
  if (partOfSpeech === 'verb' && verb?.auxiliary && !isVerbEmpty(verb)) {
    const { ich, du, er, wir, ihr, sie } = verb.present;
    lexeme.verb = {
      auxiliary: verb.auxiliary,
      separable: verb.separable,
      irregular: verb.irregular,
      present: {
        ich: ich.trim(),
        du: du.trim(),
        er: er.trim(),
        wir: wir.trim(),
        ihr: ihr.trim(),
        sie: sie.trim(),
      },
      praeteritum: verb.praeteritum.trim(),
      partizip2: verb.partizip2.trim(),
    };
  }
  const comparative = textOrNull(adjective?.comparative);
  const superlative = textOrNull(adjective?.superlative);
  if (partOfSpeech === 'adjective' && (comparative || superlative)) {
    lexeme.adjective = { comparative, superlative };
  }
  return lexeme;
}
