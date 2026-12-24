import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MODES,
  checkContrast,
  contrastRatio,
  loadBlocks,
  parseBlocks,
  parseColor,
  resolveTokens
} from './check-contrast.mjs';

const near = (actual, expected, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected} ± ${tolerance}`);
const hex = (value) =>
  '#' + parseColor(value).slice(0, 3).map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');

test('every token pair passes WCAG AA on every surface, theme and contrast mode', async () => {
  const failed = checkContrast(await loadBlocks())
    .filter(({ ok }) => !ok)
    .map((r) => `${r.surface}/${r.theme}/${r.contrast} ${r.foreground} on ${r.background}: ${r.ratio}`);
  assert.deepEqual(failed, []);
});

test('covers three surfaces, two themes and two contrast modes', () => {
  assert.equal(MODES.length, 12);
});

test('contrast ratios match the WCAG reference values', () => {
  near(contrastRatio('#000', '#fff'), 21);
  near(contrastRatio('#767676', '#fff'), 4.54);
  near(contrastRatio('#fff', '#fff'), 1);
  // Translucent colours are flattened over what is behind them.
  near(contrastRatio('rgb(0 0 0 / 50%)', '#fff'), contrastRatio('#808080', '#fff'), 0.05);
});

test('parses the colour forms used in the token files', () => {
  assert.equal(hex('oklch(62.8% 0.2577 29.23deg)'), '#ff0000');
  assert.equal(hex('color-mix(in srgb, #fff 25%, #000)'), '#404040');
  assert.equal(hex('color-mix(in oklch, #fff, #000)'), '#636363');
  assert.throws(() => parseColor('rebeccapurple'), /Unsupported colour/);
});

test('var() resolves where the property is declared, as in a browser', () => {
  const blocks = parseBlocks(`
    // comment
    :root { --a: #111; --b: var(--a); }
    [data-surface] { --a: #222; }
    [data-surface='landing'] { --a: #333; --c: var(--a); }
    :root[data-theme='dark'] [data-surface='landing'] { --a: #444; }
  `);
  const read = (surface, theme) =>
    Object.fromEntries(resolveTokens(blocks, { surface, theme, contrast: 'normal' }));

  assert.deepEqual(read('core', 'light'), { '--a': '#111', '--b': '#111' });
  assert.deepEqual(read('learning', 'light'), { '--a': '#222', '--b': '#111' });
  assert.deepEqual(read('landing', 'light'), { '--a': '#333', '--b': '#111', '--c': '#333' });
  assert.deepEqual(read('landing', 'dark'), { '--a': '#444', '--b': '#111', '--c': '#444' });
});

test('refuses what it cannot check', () => {
  const light = { surface: 'core', theme: 'light', contrast: 'normal' };
  assert.throws(() => resolveTokens(parseBlocks(':root { --a: var(--nope); }'), light), /Unknown token --nope/);
  assert.throws(() => resolveTokens(parseBlocks(':root { --a: var(--b); --b: var(--a); }'), light), /cycle/);
  assert.throws(() => resolveTokens(parseBlocks('.card { --a: #111; }'), light), /Unsupported selector/);
  assert.throws(() => parseBlocks('@media print { :root { --a: #111; } }'), /Unparsed token source|Cannot parse/);
});
