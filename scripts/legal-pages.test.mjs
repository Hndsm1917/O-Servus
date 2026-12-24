import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

// The privacy page says what the site stores and sends. These checks fail when
// the code starts doing something the page does not mention.
const SRC = new URL('../apps/web/src/', import.meta.url);
const privacy = await readFile(new URL('app/features/legal/privacy.ts', SRC), 'utf8');

async function storageKeysInCode() {
  const files = (await readdir(new URL('app/', SRC), { recursive: true })).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.includes('legal')
  );
  const sources = await Promise.all(files.map((file) => readFile(new URL(`app/${file}`, SRC), 'utf8')));
  return sources.flatMap((source) => [...source.matchAll(/['"`](o-servus-[a-z-]+)/g)].map((match) => match[1]));
}

const listedKeys = [...privacy.matchAll(/\bo-servus-[a-z-]+/g)].map((match) => match[0]);
// A constant ending in "-" is a prefix, the trainer mode follows it.
const matches = (listed, key) => (key.endsWith('-') ? listed.startsWith(key) : listed === key);

test('the privacy page lists every storage key and no key that is gone', async () => {
  const keys = await storageKeysInCode();
  assert.ok(keys.length >= 9, `only ${keys.length} keys found in the code`);
  assert.deepEqual(keys.filter((key) => !listedKeys.some((listed) => matches(listed, key))), []);
  assert.deepEqual(listedKeys.filter((listed) => !keys.some((key) => matches(listed, key))), []);
});

test('the privacy page says the sign-up form is not connected only while that is true', async () => {
  const environment = await readFile(new URL('environments/environment.ts', SRC), 'utf8');
  const connected = !/signupsEndpoint: ''/.test(environment);
  assert.equal(privacy.includes('noch nicht angeschlossen'), !connected);
});

test('the site loads nothing from other hosts', async () => {
  const index = await readFile(new URL('index.html', SRC), 'utf8');
  const fonts = await readFile(new URL('styles/_fonts.scss', SRC), 'utf8');
  assert.doesNotMatch(index + fonts, /(?:src|href)=["']https?:|url\(["']?(?:https?:)?\/\//);
});
