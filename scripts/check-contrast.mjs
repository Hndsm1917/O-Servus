// WCAG 2.2 contrast gate for the design tokens (docs/design-system.md).
// Resolves apps/web/src/styles/_tokens.scss + _surfaces.scss for every
// surface × theme × contrast mode the way a browser would, then checks PAIRS.
// Usage: pnpm check:contrast [--all]   (exit 1 on failures; --all prints every pair)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STYLES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../apps/web/src/styles'
);

// 'core' is the page without data-surface: what the app uses until a layout opts in.
export const SURFACES = ['core', 'landing', 'learning'];
export const MODES = SURFACES.flatMap((surface) =>
  ['light', 'dark'].flatMap((theme) =>
    ['normal', 'high'].map((contrast) => ({ surface, theme, contrast }))
  )
);

const TEXT = 4.5; // SC 1.4.3, normal-size text
const UI = 3; // SC 1.4.11, control boundaries, focus rings, graphics

// [foreground, background, minimum ratio, only these surfaces (default: all)]
export const PAIRS = [
  ['--color-text-primary', '--color-surface', TEXT],
  ['--color-text-primary', '--color-surface-sunken', TEXT],
  ['--color-text-primary', '--color-surface-panel', TEXT],
  ['--color-text-primary', '--wash-rose', TEXT],
  ['--color-text-secondary', '--color-surface', TEXT],
  ['--color-text-secondary', '--color-surface-sunken', TEXT],
  ['--color-text-secondary', '--color-surface-panel', TEXT],
  ['--color-text-secondary', '--wash-rose', TEXT],
  ['--color-text-muted', '--color-surface', TEXT],
  ['--color-text-muted', '--color-surface-sunken', TEXT],

  ['--on-accent', '--fill-accent', TEXT],
  ['--on-accent', '--fill-accent-hover', TEXT],
  ['--on-accent', '--fill-accent-active', TEXT],
  ['--text-accent', '--color-surface', TEXT],
  ['--text-accent', '--color-surface-sunken', TEXT],
  ['--text-accent', '--bg-accent', TEXT],
  ['--text-link', '--color-surface', TEXT],
  ['--text-link', '--color-surface-panel', TEXT],
  ['--text-selected', '--bg-selected', TEXT],
  ['--text-label', '--bg-label', TEXT],
  // A pressed toggle must differ from the page in lightness, not only in hue.
  ['--bg-selected', '--color-surface', UI, ['landing', 'learning']],

  ['--text-success', '--bg-success', TEXT],
  ['--text-warning', '--bg-warning', TEXT],
  ['--text-danger', '--bg-danger', TEXT],
  ['--text-success', '--color-surface', TEXT],
  ['--text-warning', '--color-surface', TEXT],
  ['--text-danger', '--color-surface', TEXT],

  ['--color-border-control', '--color-surface', UI],
  ['--color-border-control', '--color-surface-panel', UI],
  ['--border-selected', '--color-surface', UI],
  ['--border-success', '--color-surface', UI],
  ['--border-warning', '--color-surface', UI],
  ['--border-danger', '--color-surface', UI],
  ['--color-focus-ring', '--color-surface', UI],
  ['--color-focus-ring', '--color-surface-panel', UI],

  // The stage is safe at its brightest stops, so text may sit anywhere on it.
  ...['--stage-base', '--stage-glow', '--stage-glow-rose', '--stage-glow-low'].flatMap((stop) => [
    ['--color-text-on-dark', stop, TEXT, ['landing']],
    ['--color-text-on-dark-secondary', stop, TEXT, ['landing']],
    ['--color-border-on-dark', stop, UI, ['landing']]
  ]),
  ['--on-stage-action', '--stage-action', TEXT, ['landing']],
  ['--on-stage-action', '--stage-action-hover', TEXT, ['landing']]
];

// ---- Colour maths ----

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp01 = (c) => Math.min(1, Math.max(0, c));

function rgbToOklab([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}

function oklabToRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ].map((c) => clamp01(toGamma(Math.max(0, c))));
}

const oklabToOklch = ([L, a, b]) => [
  L,
  Math.hypot(a, b),
  ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
];
const oklchToOklab = ([L, C, H]) => [
  L,
  C * Math.cos((H * Math.PI) / 180),
  C * Math.sin((H * Math.PI) / 180)
];

const percentOr = (raw, scale = 1) => (raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw) / scale);

/** Splits on a separator that is not inside parentheses. */
function splitTopLevel(text, separator) {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === separator && depth === 0) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Parses the colour forms the token files use into [r, g, b, alpha], all 0..1. */
export function parseColor(value) {
  const text = value.trim().toLowerCase();
  if (text === 'transparent') return [0, 0, 0, 0];

  const hex = /^#([\da-f]{3}|[\da-f]{6})$/.exec(text)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [...[0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255), 1];
  }

  const call = /^([a-z-]+)\((.*)\)$/s.exec(text);
  if (!call) throw new Error(`Unsupported colour: ${value}`);
  const [, name, args] = call;

  if (name === 'rgb' || name === 'oklch') {
    const [channels, alpha = '1'] = splitTopLevel(args, '/');
    const [x, y, z] = channels.split(/\s+/);
    const rgb =
      name === 'rgb'
        ? [x, y, z].map((c) => percentOr(c, 255))
        : oklabToRgb(oklchToOklab([percentOr(x), parseFloat(y), parseFloat(z)]));
    return [...rgb, percentOr(alpha)];
  }
  if (name === 'color-mix') return mix(args);

  throw new Error(`Unsupported colour: ${value}`);
}

/** color-mix(in srgb | oklch, a p%, b) for opaque colours. */
function mix(args) {
  const [space, first, second] = splitTopLevel(args, ',');
  const read = (part) => {
    const [, color, percent] = /^(.*?)(?:\s+([\d.]+)%)?$/s.exec(part);
    return { color: parseColor(color), weight: percent === undefined ? null : Number(percent) / 100 };
  };
  const a = read(first);
  const b = read(second);
  if (a.color[3] !== 1 || b.color[3] !== 1) throw new Error(`color-mix needs opaque colours: ${args}`);
  const t = a.weight === null ? 1 - (b.weight ?? 0.5) : a.weight; // share of the first colour
  const lerp = (x, y) => x * t + y * (1 - t);
  const [rgbA, rgbB] = [a.color.slice(0, 3), b.color.slice(0, 3)];

  if (space === 'in srgb') return [...rgbA.map((c, i) => lerp(c, rgbB[i])), 1];
  if (space !== 'in oklch') throw new Error(`Unsupported mix space: ${space}`);

  const [la, lb] = [rgbA, rgbB].map((rgb) => oklabToOklch(rgbToOklab(rgb)));
  // An achromatic colour has no hue of its own: CSS takes the other colour's.
  if (la[1] < 1e-4) la[2] = lb[2];
  if (lb[1] < 1e-4) lb[2] = la[2];
  let delta = la[2] - lb[2];
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return [...oklabToRgb(oklchToOklab([lerp(la[0], lb[0]), lerp(la[1], lb[1]), lb[2] + delta * t])), 1];
}

const over = (top, bottom) => bottom.map((c, i) => (i === 3 ? 1 : top[i] * top[3] + c * (1 - top[3])));

const luminance = ([r, g, b]) =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

/** Contrast of two CSS colours; translucent ones are flattened over `page`. */
export function contrastRatio(foreground, background, page = '#fff') {
  const bg = over(parseColor(background), parseColor(page));
  const fg = over(parseColor(foreground), bg);
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- Token cascade ----

/** Reads flat `selector { --name: value; }` blocks. Anything else is an error, not a guess. */
export function parseBlocks(source) {
  // `//` inside url(data:… http://…) is not a comment, so require line start or whitespace.
  const css = source.replace(/(^|\s)\/\/.*$/gm, '$1').replace(/^\s*@use .*$/gm, '');
  const blocks = [];
  const rest = css.replace(/([^{}]+)\{([^{}]*)\}/g, (_, selector, body) => {
    const declarations = new Map();
    for (const line of body.split(';').map((part) => part.trim()).filter(Boolean)) {
      const match = /^(--[\w-]+|[a-z-]+):\s*(.+)$/s.exec(line);
      if (!match) throw new Error(`Cannot parse declaration: ${line}`);
      if (match[1].startsWith('--')) declarations.set(match[1], match[2].replace(/\s+/g, ' '));
    }
    blocks.push(...selector.split(',').map((part) => ({ selector: part.trim(), declarations })));
    return '';
  });
  if (rest.trim()) throw new Error(`Unparsed token source: ${rest.trim().slice(0, 80)}`);
  return blocks;
}

const ROOT = /^:root((?:\[data-(?:theme|contrast)='\w+'\])*)$/;
const SURFACE = /^\[data-surface(?:='(\w+)')?\]$/;

/** Declarations that win for <html> and for the [data-surface] element in one mode. */
function cascade(blocks, { surface, theme, contrast }) {
  const attributes = { theme, contrast };
  const layers = { root: [], surface: [] };

  blocks.forEach(({ selector, declarations }, order) => {
    const parts = selector.split(/\s+/);
    const root = ROOT.exec(parts[0]);
    const scope = SURFACE.exec(parts.at(-1));
    if (parts.length > 2 || (parts.length === 2 && !(root && scope)) || (!root && !scope)) {
      throw new Error(`Unsupported selector in token files: ${selector}`);
    }
    const conditions = [...(root?.[1] ?? '').matchAll(/data-(\w+)='(\w+)'/g)];
    if (conditions.some(([, name, value]) => attributes[name] !== value)) return;
    if (scope && (surface === 'core' || (scope[1] && scope[1] !== surface))) return;
    const specificity = (root ? 1 : 0) + conditions.length + (scope ? 1 : 0);
    layers[scope ? 'surface' : 'root'].push({ specificity, order, declarations });
  });

  const merge = (rules) =>
    new Map(
      rules
        .sort((a, b) => a.specificity - b.specificity || a.order - b.order)
        .flatMap(({ declarations }) => [...declarations])
    );
  return { root: merge(layers.root), surface: merge(layers.surface) };
}

/**
 * Computed tokens for one mode. var() resolves on the element that declares
 * the property, so a surface that overrides --text-accent but not a token
 * defined through it keeps the inherited value — exactly like in a browser.
 */
export function resolveTokens(blocks, mode) {
  const layers = cascade(blocks, mode);
  const compute = (own, inherited) => {
    const done = new Map(inherited);
    const visit = (name, trail) => {
      if (!own.has(name)) {
        if (!inherited.has(name)) throw new Error(`Unknown token ${name} (${trail.join(' → ')})`);
        return inherited.get(name);
      }
      if (trail.includes(name)) throw new Error(`Token cycle: ${[...trail, name].join(' → ')}`);
      return own
        .get(name)
        .replace(/var\((--[\w-]+)\)/g, (_, inner) => visit(inner, [...trail, name]));
    };
    for (const name of own.keys()) done.set(name, visit(name, []));
    return done;
  };
  const root = compute(layers.root, new Map());
  return compute(layers.surface, root);
}

export async function loadBlocks() {
  const files = ['_tokens.scss', '_surfaces.scss'];
  const sources = await Promise.all(files.map((f) => readFile(path.join(STYLES_DIR, f), 'utf8')));
  return sources.flatMap(parseBlocks);
}

export function checkContrast(blocks) {
  return MODES.flatMap((mode) => {
    const tokens = resolveTokens(blocks, mode);
    const read = (name) => {
      if (!tokens.has(name)) throw new Error(`Unknown token ${name} on ${mode.surface}`);
      return tokens.get(name);
    };
    return PAIRS.filter(([, , , only]) => !only || only.includes(mode.surface)).map(
      ([foreground, background, minimum]) => {
        const ratio = contrastRatio(read(foreground), read(background), read('--color-surface'));
        return { ...mode, foreground, background, minimum, ratio, ok: ratio >= minimum };
      }
    );
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = checkContrast(await loadBlocks());
  const failed = results.filter(({ ok }) => !ok);
  for (const r of process.argv.includes('--all') ? results : failed) {
    const mode = `${r.surface}/${r.theme}${r.contrast === 'high' ? '/high-contrast' : ''}`;
    // Truncate, do not round: 4.499 must not read as 4.50.
    const ratio = (Math.floor(r.ratio * 100) / 100).toFixed(2);
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${mode}: ${r.foreground} on ${r.background} = ${ratio} (min ${r.minimum})`);
  }
  console.log(`${results.length - failed.length}/${results.length} pairs pass in ${MODES.length} modes`);
  if (failed.length) process.exitCode = 1;
}
