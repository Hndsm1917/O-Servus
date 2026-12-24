import { TestBed } from '@angular/core/testing';
import { ApplicationInitStatus } from '@angular/core';

import { appConfig } from '../../app.config';

describe('removeOutdatedKeys', () => {
  it('should run when the site starts and leave the keys in use alone', async () => {
    localStorage.setItem('o-servus-exercise-progress', '["day-1-gap"]');
    localStorage.setItem('o-servus-exercise-progress-en', '["day-1-gap"]');

    TestBed.configureTestingModule({ providers: appConfig.providers });
    await TestBed.inject(ApplicationInitStatus).donePromise;

    expect(localStorage.getItem('o-servus-exercise-progress')).toBeNull();
    expect(localStorage.getItem('o-servus-exercise-progress-en')).toBe('["day-1-gap"]');
    localStorage.clear();
  });
});
