import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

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

  it('replaces the entry when the same address is sent again', async () => {
    const service = create();

    await service.submit({ name: 'Ben', email: 'ben@example.com', message: '' }, 'en');
    await service.submit({ name: 'Ben B.', email: ' ben@example.com ', message: 'Hi' }, 'en');
    await service.submit({ name: 'Eva', email: 'eva@example.com', message: '' }, 'de');

    expect(service.signups().map(({ name }) => name)).toEqual(['Ben B.', 'Eva']);
  });
});
