import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Exercise, Unit } from '@o-servus/shared';

import { stubDialog } from '../../../testing/dialog';
import { FILES, provideLearningData } from '../../../testing/learning-data';
import { routes } from '../../app.routes';
import { PlaylistsService } from '../../features/learning/words/playlists.service';
import { CONTENT_LANG } from './content-lang.directive';

/** Stand in every course text and every German text, so the test sees where one is rendered. */
const MARK = '¶';
const GERMAN = '§';
const COURSE_TEXT = new Set([
  'translation',
  'instructions',
  'hint',
  'summary',
  'subtitle',
  'goal',
  'description',
  'note'
]);
const GERMAN_TEXT = new Set(['headword', 'textBefore', 'title']);

const UNITS: Unit[] = [
  {
    id: 'day-1',
    day: 1,
    week: 1,
    title: 'First steps',
    grammarSummary: [
      { type: 'paragraph', text: `Theory ${MARK}` },
      { type: 'example', text: `Ich bin da. ${GERMAN}` }
    ],
    wordIds: ['tram', 'bag']
  }
];
const EXERCISES: Exercise[] = [
  {
    id: 'e1',
    type: 'gap-fill',
    instructions: 'Fill in',
    items: [{ textBefore: 'Ich', textAfter: 'da.', hint: 'to be', answer: 'bin' }]
  },
  { id: 'e2', type: 'speaking', instructions: 'Say it', prompts: [`Servus! ${GERMAN}`], checklist: [`Loud ${MARK}`] },
  {
    id: 'e3',
    type: 'free-production',
    instructions: 'Write',
    minSentences: 1,
    checklist: [`Two verbs ${MARK}`],
    sampleAnswers: ['Ich bin da.']
  }
];

/** Adds a mark to everything the course says: in its own language and in German. */
function marked(files: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(files), function (this: Record<string, unknown>, key, value: unknown) {
    // Units and topics have course titles; levels and exams have German names.
    const isCourseTitle = key === 'title' && ('wordIds' in this || 'skills' in this);
    if (key === 'skills') return (value as string[]).map((skill) => `${skill} ${MARK}`);
    if (typeof value !== 'string') return value;
    if (COURSE_TEXT.has(key) || isCourseTitle) return `${value} ${MARK}`;
    return GERMAN_TEXT.has(key) ? `${value} ${GERMAN}` : value;
  }) as Record<string, unknown>;
}

describe('ContentLang', () => {
  let host: HTMLElement;

  const open = async (url: string): Promise<RouterTestingHarness> => {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    host = harness.fixture.nativeElement as HTMLElement;
    return harness;
  };
  /** Texts with a mark, each with the language it would be read in. */
  const textsWith = (mark: string): { text: string; lang: string | undefined }[] => {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const found = [];
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim() ?? '';
      const lang = walker.currentNode.parentElement?.closest<HTMLElement>('[lang]')?.lang;
      if (text.includes(mark)) found.push({ text, lang });
    }
    return found;
  };
  /** The exact count: a text that stops being rendered would pass unseen. */
  const expectMarked = (count: number): void => {
    expect(textsWith(MARK)).toHaveLength(count);
    expect(textsWith(MARK).filter(({ lang }) => lang !== CONTENT_LANG)).toEqual([]);
    // The other way round: German and the words of the menus are not course text.
    expect(textsWith(GERMAN).filter(({ lang }) => lang !== 'de')).toEqual([]);
    const marked = [...host.querySelectorAll(`[lang="${CONTENT_LANG}"]`)];
    expect(marked.filter((element) => !element.textContent?.includes(MARK))).toEqual([]);
    const bars = [...host.querySelectorAll<HTMLElement>(`progress[aria-label*="${GERMAN}"]`)];
    expect(bars.filter(({ lang }) => lang !== 'de')).toEqual([]);
    // A name in an attribute has the language of its element, which may be German.
    expect(host.querySelectorAll(`[aria-label*="${MARK}"]`)).toHaveLength(0);
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    stubDialog();
    const files = marked({ ...FILES, 'data/units.json': UNITS, 'data/exercises/day-1.json': EXERCISES });
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData(files)] });
  });

  it.each([
    ['/learning/lexicon', 2],
    ['/learning/units', 1],
    ['/learning/units/1', 11],
    ['/learning/trainer', 1],
    ['/learning/roadmap', 7]
  ])('should mark every course text on %s', async (url, count) => {
    await open(url);

    expectMarked(count);
  });

  it.each([
    ['/learning/lexicon', '.lexeme-row', 4],
    ['/learning/roadmap', '.roadmap__level:first-of-type li .roadmap-node', 11],
    ['/learning/roadmap', '.roadmap-node--exam', 9]
  ])('should mark the details opened on %s with %s', async (url, button, count) => {
    const { fixture } = await open(url);
    [...host.querySelectorAll<HTMLElement>(button)].at(-1)?.click();
    await fixture.whenStable();

    expect(host.querySelector('dialog')).not.toBeNull();
    expectMarked(count);
  });

  it('should mark a day deck and the answer of the trainer', async () => {
    // The first word, the one with an example.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { fixture } = await open('/learning/trainer');
    [...host.querySelectorAll<HTMLElement>('.deck')].find((deck) => deck.textContent?.includes(MARK))?.click();
    await fixture.whenStable();
    host.querySelector<HTMLElement>('.trainer .btn--primary')?.click();
    await fixture.whenStable();

    // The topic of the day, the translation of the word and of its example.
    expectMarked(3);
  });

  it('should mark the translation next to an answer', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { fixture } = await open('/learning/trainer');
    [...host.querySelectorAll<HTMLElement>('.deck-picker .toggle')].at(1)?.click();
    await fixture.whenStable();
    [...host.querySelectorAll<HTMLElement>('.deck')].find((deck) => deck.textContent?.includes(MARK))?.click();
    await fixture.whenStable();
    host.querySelector<HTMLElement>('.trainer__card button')?.click();
    await fixture.whenStable();

    expect(host.querySelector('.trainer .notice')?.textContent).toContain(MARK);
    expectMarked(2);
  });

  it("should not claim a language for the learner's own words", async () => {
    TestBed.inject(PlaylistsService).addList('Mine', [
      {
        term: 'Rucksack',
        article: 'der',
        plural: null,
        translation: 'backpack',
        example: 'Der Rucksack ist schwer.',
        exampleTranslation: 'The backpack is heavy.',
        isAustrian: true
      }
    ]);
    const { fixture } = await open('/learning/trainer');
    host.querySelector<HTMLElement>('.deck--editable')?.click();
    await fixture.whenStable();
    host.querySelector<HTMLElement>('.trainer .btn--primary')?.click();
    await fixture.whenStable();

    const translation = host.querySelector('.trainer__translation');
    expect(translation?.textContent).toBe('backpack');
    // Nothing between the word and the page itself says otherwise.
    expect(translation?.closest('[lang]')).toBe(document.documentElement);
    const example = host.querySelector('.trainer__result .trainer__note');
    expect(example?.textContent).toBe('The backpack is heavy.');
    expect(example?.closest('[lang]')).toBe(document.documentElement);
    expect(host.querySelector('.trainer__example')?.textContent).toBe('Der Rucksack ist schwer.');
    expect(host.querySelector('.trainer .badge')?.textContent).toBe('Austrian');
  });

  it('should mark the translations in the playlist editor', async () => {
    const { fixture } = await open('/learning/playlists');
    host.querySelector<HTMLElement>('.playlists__create')?.click();
    await fixture.whenStable();
    const search = host.querySelector<HTMLInputElement>('#dict-search');
    if (search) search.value = 'Straßenbahn';
    search?.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expectMarked(1);

    host.querySelector<HTMLElement>('.playlist-editor__suggestion')?.click();
    await fixture.whenStable();
    expect(host.querySelector('.playlist-editor__suggestion')).toBeNull();
    expectMarked(1);
  });
});
