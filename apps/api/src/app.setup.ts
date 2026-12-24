import helmet from 'helmet';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { UnavailableFilter } from './common/unavailable.filter.js';
import type { AppConfig } from './config/app-config.js';

export const GLOBAL_PREFIX = 'api';

/** The admin has no login, so with it the API answers this computer only. */
export async function listen(app: INestApplication, { admin, port }: AppConfig): Promise<void> {
  if (admin) await app.listen(port, '127.0.0.1');
  else await app.listen(port);
}

/** Shared by main.ts and the e2e tests so both run the same HTTP surface. */
export function configureApp(app: INestApplication, config: AppConfig): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
  // Security headers (and no X-Powered-By). The API is public read-only data, so
  // cross-origin reads are fine; CORS still decides who may call it from a browser.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      // Without this the browser would upgrade Swagger UI's assets to https on plain-http localhost.
      contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } },
    }),
  );
  app.useGlobalFilters(new UnavailableFilter());

  if (config.corsOrigins.length > 0) {
    app.enableCors({ origin: config.corsOrigins, methods: ['GET', 'HEAD'] });
  }

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('O-Servus API')
      .setDescription('Content API: lexicon, units and exercises.')
      .setVersion('0.1.0')
      .build(),
  );
  SwaggerModule.setup(`${GLOBAL_PREFIX}/docs`, app, document);
}
