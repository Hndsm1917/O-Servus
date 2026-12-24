import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { SignupsService } from './signups.service';

const KEY = 'o-servus-signups';
const STORED = {
  version: 1,
  signups: [
    {
      id: 'signup-1',
      name: 'Anna',
      email: 'anna@example.com',
      message: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      locale: 'de'
    }
  ]
};

describe('SignupsService', () => {
  const create = (): SignupsService => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    return TestBed.inject(SignupsService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('writes nothing to storage on construction', () => {
    create();

    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('reads back a stored version 1 document', () => {
    localStorage.setItem(KEY, JSON.stringify(STORED));

    expect(create().signups()).toEqual(STORED.signups);
  });

  it('starts empty when the stored document is not ours', () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, signups: [] }));

    expect(create().signups()).toEqual([]);
  });

  it('stores a submission locally and exports it', async () => {
    const service = create();

    const result = await service.submit(
      { name: ' Ben ', email: 'ben@example.com', message: 'Hi' },
      'en'
    );

    expect(result).toBe('stored-locally');
    expect(service.signups()[0]).toMatchObject({ name: 'Ben', locale: 'en' });
    expect(JSON.parse(localStorage.getItem(KEY) ?? '{}').signups).toHaveLength(1);
    expect(JSON.parse(service.exportJson()).version).toBe(1);
  });

  it('updates the entry of someone who signs up again and keeps the first date', async () => {
    localStorage.setItem(KEY, JSON.stringify(STORED));
    const service = create();

    await service.submit({ name: ' anna', email: 'Anna@example.com ', message: 'Hi' }, 'en');

    expect(service.signups()).toHaveLength(1);
    expect(service.signups()[0]).toMatchObject({
      id: 'signup-1',
      message: 'Hi',
      createdAt: STORED.signups[0].createdAt
    });
  });

  it('keeps both people who share an address', async () => {
    const service = create();

    await service.submit({ name: 'Ben', email: 'family@example.com', message: '' }, 'en');
    await service.submit({ name: 'Eva', email: 'family@example.com', message: '' }, 'en');

    expect(service.signups().map(({ name }) => name)).toEqual(['Ben', 'Eva']);
  });

  describe('with an endpoint', () => {
    const DRAFT = { name: 'Ben', email: 'ben@example.com', message: '' };

    beforeEach(() => (environment.signupsEndpoint = '/api/signups'));
    afterEach(() => {
      environment.signupsEndpoint = '';
      vi.useRealTimers();
    });

    it('sends the entry it has stored', async () => {
      const service = create();
      const result = service.submit(DRAFT, 'en');
      const request = TestBed.inject(HttpTestingController).expectOne('/api/signups');
      request.flush(null);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(service.signups()[0]);
      await expect(result).resolves.toBe('sent');
    });

    it('reports a failure and keeps one entry after another try', async () => {
      const service = create();
      const http = TestBed.inject(HttpTestingController);

      const first = service.submit(DRAFT, 'en');
      http.expectOne('/api/signups').flush(null, { status: 500, statusText: 'Server Error' });
      await expect(first).resolves.toBe('failed');

      const second = service.submit(DRAFT, 'en');
      http.expectOne('/api/signups').flush(null);
      await expect(second).resolves.toBe('sent');
      expect(service.signups()).toHaveLength(1);
    });

    it('gives up on a server that does not answer', async () => {
      vi.useFakeTimers();
      const result = create().submit(DRAFT, 'en');
      await vi.advanceTimersByTimeAsync(10_000);

      await expect(result).resolves.toBe('failed');
    });
  });
});
