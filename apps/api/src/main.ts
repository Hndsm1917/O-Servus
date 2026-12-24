import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { ConfigError, loadConfig } from './config/app-config.js';

async function bootstrap(): Promise<void> {
  // Validate before Nest starts so a bad environment gives one readable message.
  const config = loadConfig();
  const app = await NestFactory.create(AppModule.forRoot(config));
  configureApp(app, config);
  app.enableShutdownHooks();
  // The admin has no login, so with it the API answers this computer only.
  if (config.admin) await app.listen(config.port, '127.0.0.1');
  else await app.listen(config.port);
  console.log(`O-Servus API listening on port ${config.port} (docs: /api/docs)${config.admin ? ', admin on, this computer only' : ''}`);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof ConfigError) {
    console.error(error.message);
  } else {
    console.error('API failed to start:', error instanceof Error ? error.message : error);
  }
  process.exit(1);
});
