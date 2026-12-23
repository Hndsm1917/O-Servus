import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { LexiconModule } from './lexicon/lexicon.module.js';
import { UnitsModule } from './units/units.module.js';

@Module({
  imports: [ConfigModule, DatabaseModule, HealthModule, LexiconModule, UnitsModule],
})
export class AppModule {}
