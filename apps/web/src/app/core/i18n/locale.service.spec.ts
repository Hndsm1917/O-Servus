import { TestBed } from '@angular/core/testing';

import { LocaleService } from './locale.service';

describe('LocaleService', () => {
  const create = (): LocaleService => {
    TestBed.resetTestingModule();
    return TestBed.inject(LocaleService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  it('writes nothing to storage on construction', () => {
    create();

    expect(localStorage.getItem('o-servus-locale')).toBeNull();
  });

  it('reads back a stored legacy locale and applies it to the document', () => {
    localStorage.setItem('o-servus-locale', 'de');

    const service = create();

    expect(service.locale()).toBe('de');
    expect(document.documentElement.getAttribute('lang')).toBe('de');
  });

  it('ignores an unsupported stored locale', () => {
    localStorage.setItem('o-servus-locale', 'fr');

    expect(['en', 'de']).toContain(create().locale());
  });

  it('stores the locale only after an explicit set', () => {
    const service = create();

    service.setLocale('de');

    expect(localStorage.getItem('o-servus-locale')).toBe('de');
    expect(service.t()).toBeTruthy();
  });
});
