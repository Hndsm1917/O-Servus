import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { LevelId, LexiconResponse } from '@o-servus/shared';
import { groupBy, toLexeme } from './lexicon.mapper.js';
import { LexiconRepository } from './lexicon.repository.js';

@Injectable()
export class LexiconService {
  constructor(private readonly repository: LexiconRepository) {}

  /**
   * `locale` is a hint: the web app sends its UI language ("en", "de") while the
   * content exists in one language today. If there are translations for the hint
   * they are used (per-lexeme gaps fall back to the content locale); otherwise
   * the content locale is served. The body's `locale` says what was served.
   */
  async getLexicon(requestedLocale: string | undefined): Promise<LexiconResponse> {
    const snapshot = await this.repository.loadSnapshot(requestedLocale);
    if (!snapshot) {
      throw new ServiceUnavailableException('Content not loaded (run db:seed)');
    }
    const { locale, lexemes: lexemeRows, examples: exampleRows, lexemeUnits: unitRows } = snapshot;
    const examples = groupBy(exampleRows, (row) => row.lexeme_id);
    const days = groupBy(unitRows, (row) => row.lexeme_id);

    return {
      locale,
      // From the seed source until real users exist (no auth yet).
      userLevel: snapshot.userLevel as LevelId,
      lexemes: lexemeRows.map((row) =>
        toLexeme(
          row,
          examples.get(row.id) ?? [],
          (days.get(row.id) ?? []).map((unit) => unit.day),
        ),
      ),
    };
  }
}
