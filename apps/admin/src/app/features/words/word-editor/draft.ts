import type { AdminLexeme, LexemeDraft, LexemeExample, LexemeIssue, NounDraft, VerbDraft } from '@o-servus/shared';
import { lexemeIssues } from '@o-servus/lexeme-rules';

export const EMPTY_DRAFT: LexemeDraft = {
  kind: 'word',
  level: null,
  headword: '',
  partOfSpeech: null,
  translation: '',
  isAustrian: false,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  examples: []
};

export const EMPTY_NOUN: NounDraft = { article: null, plural: null, genitive: null, noPlural: false };

export const EMPTY_VERB: VerbDraft = {
  auxiliary: null,
  separable: false,
  irregular: false,
  present: { ich: '', du: '', er: '', wir: '', ihr: '', sie: '' },
  praeteritum: '',
  partizip2: ''
};

export const newExample = (): LexemeExample => ({
  id: crypto.randomUUID(),
  text: '',
  translation: '',
  audioUrl: null
});

/** The API refuses other addresses, because they end up in `src` on the site. */
export function isMediaUrl(url: string | null): boolean {
  return url === null || (URL.canParse(url) && new URL(url).protocol === 'https:');
}

const folded = (text: string): string => text.normalize('NFC').trim().toLowerCase();

/** Words that are written the same. With another part of speech that is fine: "essen" and "das Essen". */
export function findTwins(words: AdminLexeme[], id: string, { headword }: LexemeDraft): AdminLexeme[] {
  const own = folded(headword);
  return own ? words.filter((word) => word.id !== id && folded(word.content.headword) === own) : [];
}

/** What the API will say about the word after the next save, duplicates included. */
export function issuesOf(content: LexemeDraft, dayIds: number[], twins: AdminLexeme[]): LexemeIssue[] {
  const same = content.partOfSpeech
    ? twins.filter(
        (twin) =>
          twin.content.partOfSpeech === content.partOfSpeech &&
          twin.content.headword.trim() === content.headword.trim()
      )
    : [];
  const duplicate = same.find(({ ready }) => ready) ?? same[0];
  return [
    ...(duplicate
      ? [
          {
            code: 'duplicate',
            severity: duplicate.ready ? 'error' : 'warning',
            lexemeId: duplicate.id
          } satisfies LexemeIssue
        ]
      : []),
    ...lexemeIssues(content, dayIds)
  ];
}
