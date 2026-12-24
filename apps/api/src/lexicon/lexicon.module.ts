import { Module } from '@nestjs/common';
import { LexiconController } from './lexicon.controller.js';
import { LexiconRepository } from './lexicon.repository.js';
import { LexiconService } from './lexicon.service.js';

@Module({
  controllers: [LexiconController],
  providers: [LexiconService, LexiconRepository],
  exports: [LexiconRepository],
})
export class LexiconModule {}
