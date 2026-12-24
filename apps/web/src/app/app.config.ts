import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    // A new page starts at the top, "back" returns to where the reader was. That
    // needs the page at full height right away, so services keep what they loaded.
    provideRouter(
      routes,
      // Anchors: "Join the list" on the legal pages leads to the form on the landing.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })
    )
  ],
};
