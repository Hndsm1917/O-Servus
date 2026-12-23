import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const create = (): ThemeService => {
    TestBed.resetTestingModule();
    return TestBed.inject(ThemeService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-contrast');
  });

  it('writes nothing to storage on construction', () => {
    create();

    expect(localStorage.getItem('o-servus-theme')).toBeNull();
    expect(localStorage.getItem('o-servus-contrast')).toBeNull();
  });

  it('reads back stored legacy values', () => {
    localStorage.setItem('o-servus-theme', 'dark');
    localStorage.setItem('o-servus-contrast', 'high');

    const service = create();

    expect(service.theme()).toBe('dark');
    expect(service.contrast()).toBe('high');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-contrast')).toBe('high');
  });

  it('ignores an invalid stored value', () => {
    localStorage.setItem('o-servus-theme', 'sepia');

    expect(create().theme()).toBe('light');
  });

  it('stores the mode only after an explicit set', () => {
    const service = create();

    service.toggleTheme();
    service.toggleContrast();

    expect(localStorage.getItem('o-servus-theme')).toBe('dark');
    expect(localStorage.getItem('o-servus-contrast')).toBe('high');
  });
});
