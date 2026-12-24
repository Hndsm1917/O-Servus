// The one place that says when a word is complete. The API asks here before a
// word becomes ready and before a release, `pnpm validate:data` before a commit.
// The script loads this file as it is, so it may import types only.
import type { Lexeme, LexemeDraft, LexemeIssue, LexemeIssueCode, VerbDraft } from '@o-servus/shared';

const isBlank = (text: string | null | undefined): boolean => !text?.trim();

function verbTexts(verb: VerbDraft): string[] {
  const { ich, du, er, wir, ihr, sie } = verb.present;
  return [ich, du, er, wir, ihr, sie, verb.praeteritum, verb.partizip2];
}

/** Nothing about the verb has been filled in, so there is nothing to lose. */
export function isVerbEmpty(verb: VerbDraft): boolean {
  return verb.auxiliary === null && !verb.separable && !verb.irregular && verbTexts(verb).every(isBlank);
}

/**
 * What a word lacks, judged by its own content. Duplicates need the other
 * words and are found by the API.
 */
export function lexemeIssues(word: LexemeDraft | Lexeme, dayIds: number[]): LexemeIssue[] {
  const issues: LexemeIssue[] = [];
  const error = (code: LexemeIssueCode) => issues.push({ code, severity: 'error' });
  const warning = (code: LexemeIssueCode) => issues.push({ code, severity: 'warning' });

  if (isBlank(word.headword)) error('headword-missing');
  if (!word.partOfSpeech) error('part-of-speech-missing');
  if (!word.level) error('level-missing');
  if (isBlank(word.translation)) error('translation-missing');

  if (word.partOfSpeech === 'noun') {
    const noun = word.noun;
    if (!noun?.article) error('article-missing');
    // Either a plural or the word "none", never both and never neither. A finished
    // word has no `noPlural`: there an empty plural already means "none".
    if (noun && 'noPlural' in noun && noun.noPlural !== isBlank(noun.plural)) error('plural-unconfirmed');
    if (isBlank(noun?.genitive)) warning('genitive-missing');
  }
  if (word.partOfSpeech === 'verb') {
    if (!word.verb || isVerbEmpty(word.verb)) warning('verb-forms-missing');
    else if (!word.verb.auxiliary || verbTexts(word.verb).some(isBlank)) error('verb-forms-incomplete');
  }
  if (word.partOfSpeech === 'adjective') {
    if (isBlank(word.adjective?.comparative) || isBlank(word.adjective?.superlative)) warning('degrees-missing');
  }

  if (word.examples.length === 0) warning('example-missing');
  if (word.examples.some(({ text, translation }) => isBlank(text) || isBlank(translation))) {
    error('example-incomplete');
  }
  if (word.isAustrian && isBlank(word.standardVariant)) warning('standard-variant-missing');
  if (dayIds.length === 0) warning('day-missing');
  return issues;
}

export function hasErrors(issues: LexemeIssue[]): boolean {
  return issues.some(({ severity }) => severity === 'error');
}
