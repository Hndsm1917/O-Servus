import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { PageTitleStrategy } from './core/layout/page-title.strategy';
import { removeOutdatedKeys } from './core/storage';
import { takeOverOldProgress } from './features/learning/words/old-progress';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideAppInitializer(removeOutdatedKeys),
    provideAppInitializer(takeOverOldProgress),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
    // A new page starts at the top, "back" returns to where the reader was. That
    // needs the page at full height right away, so services keep what they loaded.
    provideRouter(
      routes,
      // Anchors: "Join the list" on the legal pages leads to the form on the landing.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })
    )
  ],
};
