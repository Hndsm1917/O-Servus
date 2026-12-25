import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
import { Aside } from './aside';

describe('Aside', () => {
  let fixture: ComponentFixture<Aside>;
  let host: HTMLElement;

  const create = (files: Record<string, unknown> = {}): void => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), provideLearningData(files)]
    });
    fixture = TestBed.createComponent(Aside);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };
  const names = (): (string | undefined)[] =>
    [...host.querySelectorAll('.aside__link')].map((link) => link.textContent?.trim());

  it('should mark one section on every page inside it', async () => {
    create();
    const router = TestBed.inject(Router);
    for (const [url, section] of [
      ['/learning', 'Today'],
      ['/learning/words', 'Words'],
      ['/learning/words/lists', 'Words'],
      ['/learning/course', 'Course'],
      ['/learning/course/map', 'Course'],
      ['/learning/course/2', 'Course'],
      ['/learning/profile', 'Profile']
    ]) {
      await router.navigateByUrl(url);
      await fixture.whenStable();

      const current = [...host.querySelectorAll('.aside__link[aria-current=page]')];
      expect(current.map((link) => link.textContent?.trim())).toEqual([section]);
    }
  });

  it.each([
    ['there are no days', { 'data/units.json': [] }],
    ['the days are on their way', { 'data/units.json': NO_ANSWER_YET }],
    ['the days cannot be loaded', { 'data/units.json': undefined }]
  ])('should leave the course out while %s', (_, files) => {
    create(files);

    expect(names()).toEqual(['Today', 'Words', 'Profile']);
  });
});
