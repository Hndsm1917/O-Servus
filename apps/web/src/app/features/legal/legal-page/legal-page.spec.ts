import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { axeViolations } from '../../../../testing/axe';
import { routes } from '../../../app.routes';
import { LocaleService } from '../../../core/i18n/locale.service';
import { LEGAL } from '../legal.config';

describe('LegalPage', () => {
  const open = async (url: string): Promise<HTMLElement> => {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    return harness.fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it.each([
    ['/impressum', 'Impressum'],
    ['/datenschutz', 'Datenschutzerklärung']
  ])('should show %s in German with the owner, the town and the email', async (url, title) => {
    const host = await open(url);
    const text = host.querySelector<HTMLElement>('.legal__document');

    expect(text?.lang).toBe('de');
    expect(host.querySelector('h1')?.textContent.replace('\u00AD', '')).toBe(title);
    expect(TestBed.inject(Title).getTitle()).toBe(`${title} · Ö-Servus`);
    expect(text?.textContent).toContain(LEGAL.ownerName);
    expect(text?.textContent).toContain(LEGAL.cityLine);
    expect(text?.querySelector(`a[href="mailto:${LEGAL.contactEmail}"]`)).not.toBeNull();
    expect(text?.textContent).toContain(`Stand: ${LEGAL.lastUpdated}`);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('should not show what only a registered business has to name', async () => {
    const text = (await open('/impressum')).querySelector('.legal')?.textContent ?? '';

    expect(text).not.toMatch(/WKO|Gewerbe|GewO|UID|Steuernummer|ec\.europa\.eu/);
  });

  it('should tell only readers of the English version that the page is in German', async () => {
    const locale = TestBed.inject(LocaleService);
    locale.setLocale('en');
    const harness = await RouterTestingHarness.create('/impressum');
    const host = harness.fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.legal__note')?.textContent).toBe(locale.t().legal.germanOnly);

    locale.setLocale('de');
    await harness.fixture.whenStable();
    expect(host.querySelector('.legal__note')).toBeNull();
  });

  it('should give the site its own title back on the next page', async () => {
    const harness = await RouterTestingHarness.create('/impressum');
    await harness.navigateByUrl('/learning/profile');

    expect(TestBed.inject(Title).getTitle()).not.toContain('Impressum');
  });

  it.each(['/', '/impressum', '/datenschutz', '/learning/profile', '/style-guide'])(
    'should be one link away from %s',
    async (url) => {
      const host = await open(url);
      const links = [...host.querySelectorAll('footer a')].map((link) => link.getAttribute('href'));

      expect(links).toEqual(expect.arrayContaining(['/impressum', '/datenschutz']));
    }
  );
});
