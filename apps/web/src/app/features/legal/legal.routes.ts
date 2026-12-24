import { Routes } from '@angular/router';

import { IMPRINT } from './imprint';
import { LEGAL } from './legal.config';
import { LegalPage } from './legal-page/legal-page';
import { PRIVACY } from './privacy';

export const LEGAL_ROUTES: Routes = [
  {
    path: 'impressum',
    title: `Impressum · ${LEGAL.siteName}`,
    component: LegalPage,
    data: { document: IMPRINT }
  },
  {
    path: 'datenschutz',
    title: `Datenschutzerklärung · ${LEGAL.siteName}`,
    component: LegalPage,
    data: { document: PRIVACY }
  }
];
