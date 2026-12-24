import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

// The privacy page says what the site stores, loads and sends. These checks fail
// when the code starts doing something else, so the text gets updated with it.
const WEB = new URL('../apps/web/', import.meta.url);
const PRIVACY = 'src/app/features/legal/privacy.ts';
const STORAGE_HELPER = 'src/app/core/storage/persisted-signal.ts';

const read = (path) => readFile(new URL(path, WEB), 'utf8');
/** Comments mention addresses and storage without using them. "://" is not a comment. */
const withoutComments = (source) =>
  source
    .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')
    .replace(/(^|[\s;{}(),])\/\/(?!\S+\.\w+[^\n]*["'`)]).*$/gm, '$1');

async function sources(folder, extensions) {
  const names = await readdir(new URL(folder, WEB), { recursive: true });
  const paths = names
    .map((name) => `${folder}${name}`)
    .filter((path) => extensions.test(path) && !/\.spec\.ts$|^src\/testing\//.test(path));
  return Promise.all(paths.map(async (path) => ({ path, text: withoutComments(await read(path)) })));
}

const code = await sources('src/', /\.(ts|html|scss)$/);
const privacy = await read(PRIVACY);
const listedKeys = [...privacy.matchAll(/\bo-servus-[a-z-]+/g)].map((match) => match[0]);

/** Every key given to `persistedSignal`; a trailing "-" marks a prefix. */
function storageKeys({ path, text }) {
  const constant = (name) => text.match(new RegExp(`const ${name}\\b[^=]*= '([^']+)'`))?.[1];

  return [...text.matchAll(/persistedSignal(?:<[^(]*>)?\(\s*([^,]+),/g)].flatMap(([, argument]) => {
    const literal = argument.match(/^'([^']+)'$/)?.[1] ?? constant(argument.trim());
    if (literal) return [literal];

    // `prefix + mode`: the prefixes are the constants of that file.
    const prefixes = [...text.matchAll(/const \w+_PREFIX = '([^']+-)'/g)].map((match) => match[1]);
    assert.ok(
      /^prefix \+ \w+$/.test(argument.trim()) && prefixes.length > 0,
      `${path}: cannot tell which key "${argument.trim()}" is. Use a constant with the whole key`
    );
    return prefixes;
  });
}

test('only the storage helper touches browser storage', () => {
  const direct = code.filter(
    ({ path, text }) =>
      path !== STORAGE_HELPER &&
      path !== PRIVACY &&
      /\b(?:localStorage|sessionStorage|indexedDB|cookieStore|caches)\b|\.cookie\b/.test(text)
  );
  assert.deepEqual(direct.map(({ path }) => path), []);
});

test('the privacy page lists every storage key and no key that is gone', () => {
  const keys = code.filter(({ path }) => path !== STORAGE_HELPER).flatMap(storageKeys);
  const matches = (listed, key) => (key.endsWith('-') ? listed.startsWith(key) : listed === key);

  assert.ok(keys.length >= 9, `only ${keys.length} keys found in the code`);
  assert.deepEqual(keys.filter((key) => !listedKeys.some((listed) => matches(listed, key))), []);
  assert.deepEqual(listedKeys.filter((listed) => !keys.some((key) => matches(listed, key))), []);
});

test('nothing in the code or the content points to another host', async () => {
  // Links on the privacy page open only on a click. The rest is an XML namespace.
  const allowed = { [PRIVACY]: ['docs.github.com', 'dsb.gv.at'] };
  const data = await sources('public/', /\.(json|svg|webmanifest|css|js|html)$/);

  const foreign = [...code, ...data].flatMap(({ path, text }) =>
    [...text.matchAll(/(?:\b(?:https?|wss?):|["'`(=]\s*)\/\/([\w-]+(?:\.[\w-]+)*)/g)]
      .map((match) => match[1])
      .filter((host) => host !== 'www.w3.org' && !allowed[path]?.includes(host))
      .map((host) => `${path}: ${host}`)
  );
  assert.deepEqual(foreign, []);
});

test('the privacy page says the sign-up form is not connected only while that is true', () => {
  const environments = code.filter(({ path }) => path.startsWith('src/environments/'));
  assert.ok(environments.length >= 3);

  const connected = environments.filter(({ text }) => !/signupsEndpoint: ''/.test(text)).map(({ path }) => path);
  assert.ok(privacy.includes('noch nicht angeschlossen'), 'the sentence about the form is gone: update this test too');
  assert.deepEqual(connected, []);
});
