import { type DynamicModule, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module.js';
import type { AppConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { LexiconModule } from './lexicon/lexicon.module.js';
import { UnitsModule } from './units/units.module.js';

@Module({})
export class AppModule {
  /** Without `config.admin` the admin is not only locked, its routes do not exist. */
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule,
        DatabaseModule,
        HealthModule,
        LexiconModule,
        UnitsModule,
        ...(config.admin ? [AdminModule] : []),
      ],
    };
  }
}
