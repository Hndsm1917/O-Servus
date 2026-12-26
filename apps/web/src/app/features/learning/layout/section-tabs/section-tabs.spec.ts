import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { axeViolations } from '../../../../../testing/axe';
import { SectionTabs } from './section-tabs';

describe('SectionTabs', () => {
  it.each([
    ['words', '/learning/words', 'Lexicon'],
    ['words', '/learning/words/lists', 'Playlists'],
    ['course', '/learning/course', 'Units'],
    ['course', '/learning/course/map', 'Roadmap']
  ] as const)('should mark the current page of the section %s on %s', async (section, url, name) => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(SectionTabs);
    fixture.componentRef.setInput('section', section);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    const current = [...host.querySelectorAll('[aria-current=page]')];
    expect(current.map((link) => link.textContent)).toEqual([name]);
    expect(await axeViolations(host)).toEqual([]);
  });
});
