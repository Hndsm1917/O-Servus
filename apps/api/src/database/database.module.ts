import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { createDb, type Database } from './create-db.js';

export const DATABASE = Symbol('DATABASE');

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig): Database => createDb(config.databaseUrl, config.dbConnectionTimeoutMs),
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Closes the pg pool on app.close() / SIGTERM so the process can exit. */
  async onModuleDestroy(): Promise<void> {
    await this.db.destroy();
  }
}
