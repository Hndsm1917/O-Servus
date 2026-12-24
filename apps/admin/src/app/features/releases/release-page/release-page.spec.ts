import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { ContentRelease, Lexeme, ReleasePreview } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../testing/axe';
import { settle } from '../../../../testing/settle';
import { ReleasePage } from './release-page';

const SEMMEL: Lexeme = {
  id: 'semmel',
  kind: 'word',
  level: 'A1',
  headword: 'Semmel',
  partOfSpeech: 'noun',
  translation: 'bread roll',
  isAustrian: true,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  dayIds: [],
  noun: { article: 'die', plural: 'die Semmeln', genitive: null },
  examples: []
};
const NONE = { added: [], changed: [], removed: [] };
const NOTHING: ReleasePreview = { lexemes: NONE, units: NONE, blocked: [], drafts: 0 };
const RELEASE: ContentRelease = {
  id: 3,
  note: 'Bakery',
  createdAt: '2026-12-24T10:00:00.000Z',
  current: true,
  lexemes: 1,
  units: 0
};

describe('ReleasePage', () => {
  let fixture: ComponentFixture<ReleasePage>;
  let http: HttpTestingController;
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;

  async function answer(preview: ReleasePreview, releases: ContentRelease[] = []): Promise<void> {
    http.expectOne('/api/admin/releases/preview').flush(preview);
    http.expectOne('/api/admin/releases').flush(releases);
    await settle(fixture);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReleasePage);
  });
  afterEach(() => http.verify());

  it('shows before and after, field by field', async () => {
    const after: Lexeme = { ...SEMMEL, translation: 'roll', noun: { article: 'die', plural: null, genitive: null } };
    await answer({
      ...NOTHING,
      lexemes: { ...NONE, added: [SEMMEL], changed: [{ before: SEMMEL, after, fields: ['translation', 'noun'] }] },
      drafts: 2
    });
    const cells = [...host().querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent));
    expect(cells).toEqual([
      ['Translation', 'bread roll', 'roll'],
      ['Noun forms', 'die, die Semmeln', 'die, No plural']
    ]);
    expect(host().textContent).toContain('New words: 1');
    expect(host().textContent).toContain('2 unfinished words stay behind.');
  });

  it('publishes with a note and shows the new release', async () => {
    await answer({ ...NOTHING, lexemes: { ...NONE, added: [SEMMEL] } });
    const note = host().querySelector('input') as HTMLInputElement;
    note.value = ' Bakery ';
    note.dispatchEvent(new Event('input'));
    // A double click is one release.
    for (let i = 0; i < 2; i++) {
      host().querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    }

    // A draft saved in another tab changes nothing about the release.
    http.expectOne('/api/admin/releases/preview').flush({ ...NOTHING, lexemes: { ...NONE, added: [SEMMEL] }, drafts: 1 });
    await settle(fixture);
    const request = http.expectOne({ method: 'POST', url: '/api/admin/releases' });
    expect(request.request.body).toEqual({ note: 'Bakery' });
    request.flush(RELEASE);
    await settle(fixture);
    await answer(NOTHING, [RELEASE]);

    expect(host().querySelector('[role=status]')?.textContent).toContain('Release 3 is published.');
    expect(host().querySelector('form')).toBeNull();
    expect(host().querySelector('tbody')?.textContent).toContain('Bakery');
  });

  it('publishes nothing that the page did not show', async () => {
    const shown = { ...NOTHING, lexemes: { ...NONE, added: [SEMMEL] } };
    const grown = { ...NOTHING, lexemes: { ...NONE, added: [SEMMEL, { ...SEMMEL, id: 'tram', headword: 'Tram' }] } };
    await answer(shown);
    host().querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne('/api/admin/releases/preview').flush(grown);
    await settle(fixture);
    http.expectNone({ method: 'POST' });
    await answer(grown);
    expect(host().querySelector('[role=alert]')?.textContent).toContain('nothing was published');
    expect(host().textContent).toContain('New words: 2');
  });

  it('offers no release while a word has mistakes', async () => {
    await answer({
      ...NOTHING,
      lexemes: { ...NONE, added: [SEMMEL] },
      blocked: [{ id: 'semmel', headword: 'Semmel', issues: [{ code: 'level-missing', severity: 'error' }] }]
    });
    expect(host().querySelector('form')).toBeNull();
    expect(host().textContent).toContain('Choose the level.');
  });

  it('is accessible', { timeout: AXE_PAGE_TIMEOUT }, async () => {
    await answer(
      {
        ...NOTHING,
        lexemes: {
          ...NONE,
          added: [SEMMEL],
          changed: [{ before: SEMMEL, after: { ...SEMMEL, level: 'A2' }, fields: ['level'] }]
        }
      },
      [RELEASE]
    );
    expect(await axeViolations(host())).toEqual([]);
  });
});
