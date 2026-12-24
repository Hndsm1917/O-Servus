import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { LexiconResponse } from '@o-servus/shared';
import { LexiconRepository } from './lexicon.repository.js';

@Injectable()
export class LexiconService {
  constructor(private readonly repository: LexiconRepository) {}

  /**
   * `locale` is a hint: the web app sends its UI language ("en", "de") while the
   * content exists in one language today. If the tables have translations for the
   * hint they are used (per-lexeme gaps fall back to the content locale); a
   * release has one language. The body's `locale` says what was served.
   */
  async getLexicon(requestedLocale: string | undefined): Promise<LexiconResponse> {
    const lexicon = await this.repository.loadPublished(requestedLocale);
    if (!lexicon) throw new ServiceUnavailableException('Content not loaded (run db:seed)');
    return lexicon;
  }
}
