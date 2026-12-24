import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL, API_TIMEOUT_MS, ContentSource, type ContentResource } from './content-source';

const RESOURCE: ContentResource = {
  apiPath: 'units/day-1/exercises',
  staticPath: 'data/exercises/day-1.json'
};
const WITH_PARAMS: ContentResource = {
  apiPath: 'lexicon',
  staticPath: 'data/lexicon.json',
  params: { locale: 'en' }
};
const BODY = [{ id: 'a' }];

describe('ContentSource', () => {
  let http: HttpTestingController;
  let warn: ReturnType<typeof vi.spyOn>;

  function setup(apiBaseUrl: string): ContentSource {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: apiBaseUrl }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(ContentSource);
  }

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('reads the static file when no API is configured', () => {
    const source = setup('');
    let result: unknown;
    source.get(RESOURCE).subscribe((r) => (result = r));
    http.expectOne('data/exercises/day-1.json').flush(BODY);
    expect(result).toEqual(BODY);
  });

  it('reads the API when configured, tolerating a trailing slash', () => {
    const source = setup('/api/');
    let result: unknown;
    source.get(RESOURCE).subscribe((r) => (result = r));
    http.expectOne('/api/units/day-1/exercises').flush(BODY);
    expect(result).toEqual(BODY);
  });

  it('sends params in both modes', () => {
    const source = setup('/api');
    source.get(WITH_PARAMS).subscribe();
    const req = http.expectOne((r) => r.url === '/api/lexicon');
    expect(req.request.params.get('locale')).toBe('en');
    req.flush({});
  });

  it('falls back to the static file on a network error and warns once', () => {
    const source = setup('/api');
    const results: unknown[] = [];
    source.get(RESOURCE).subscribe((r) => results.push(r));
    http.expectOne('/api/units/day-1/exercises').error(new ProgressEvent('error'), { status: 0 });
    http.expectOne('data/exercises/day-1.json').flush(BODY);

    source.get(RESOURCE).subscribe((r) => results.push(r));
    http.expectOne('/api/units/day-1/exercises').flush('x', { status: 503, statusText: 'Down' });
    http.expectOne('data/exercises/day-1.json').flush(BODY);

    expect(results).toEqual([BODY, BODY]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('passes 404 through without falling back', () => {
    const source = setup('/api');
    let error: unknown;
    source.get(RESOURCE).subscribe({ error: (e: unknown) => (error = e) });
    http.expectOne('/api/units/day-1/exercises').flush('', { status: 404, statusText: 'Not Found' });
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(404);
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not retry the static file when it fails too', () => {
    const source = setup('/api');
    let status: number | undefined;
    source.get(RESOURCE).subscribe({ error: (e: { status: number }) => (status = e.status) });
    http.expectOne('/api/units/day-1/exercises').flush('', { status: 500, statusText: 'Err' });
    http.expectOne('data/exercises/day-1.json').flush('', { status: 500, statusText: 'Err' });
    expect(status).toBe(500);
  });

  it('falls back to the static file when the API times out', () => {
    vi.useFakeTimers();
    const source = setup('/api');
    let result: unknown;
    source.get(RESOURCE).subscribe((r) => (result = r));
    http.expectOne('/api/units/day-1/exercises');
    vi.advanceTimersByTime(API_TIMEOUT_MS + 1);
    http.expectOne('data/exercises/day-1.json').flush(BODY);
    expect(result).toEqual(BODY);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
