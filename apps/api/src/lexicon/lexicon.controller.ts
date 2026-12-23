import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { LexiconResponse } from '@o-servus/shared';
import { errorSchema, lexiconSchema } from '../common/openapi-schemas.js';
import { OptionalLocalePipe } from '../common/pipes.js';
import { LexiconService } from './lexicon.service.js';

@ApiTags('lexicon')
@Controller('lexicon')
export class LexiconController {
  constructor(private readonly service: LexiconService) {}

  @Get()
  @ApiQuery({
    name: 'locale',
    required: false,
    example: 'ru',
    description:
      'Preferred translation language. A hint: unknown but well-formed locales fall back to the content locale (200, body.locale says which).',
  })
  @ApiOkResponse({
    description: 'LexiconResponse, same shape as public/data/lexicon.json.',
    schema: lexiconSchema,
  })
  @ApiBadRequestResponse({
    description: 'Malformed locale (not like "en" or "pt-BR").',
    schema: errorSchema,
  })
  @ApiServiceUnavailableResponse({
    description: 'Database down or content not loaded.',
    schema: errorSchema,
  })
  getLexicon(@Query('locale', OptionalLocalePipe) locale?: string): Promise<LexiconResponse> {
    return this.service.getLexicon(locale);
  }
}
