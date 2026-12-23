// Snapshots a Notion "Units" database into apps/web/public/data/units.json (pnpm sync:units).
// Modelled on sync-notion-words.mjs; the token only lives in this Node process / .env.
//
// ASSUMPTIONS about the Units DB (override names via .env):
//   - one page per day; title property "Titel" (NOTION_UNITS_PROP_TITLE)
//   - number property "Day" (NOTION_UNITS_PROP_DAY), number property "Woche" (NOTION_UNITS_PROP_WEEK)
//   - relation property "Words" (NOTION_UNITS_PROP_WORDS) pointing at the Words DB; the related
//     page ids are exactly the ids in words.json (sync-notion-words uses page.id as Word.id)
//   - relation values in query results are capped at 25 refs; when `has_more` is set the full list is
//     fetched via pages.properties.retrieve (paginated)
//   - the page BODY is the theory (nested children of blocks are flattened, depth-limited): paragraph / heading / list items -> {type:'paragraph'};
//     quote / callout / code -> {type:'example'}. Other block types are ignored.
//   - unit id is "day-<Day>" to match exercises/day-N.json
import { Client } from '@notionhq/client';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateUnit } from './validate-data.mjs';

const PROPERTY_TITLE = process.env.NOTION_UNITS_PROP_TITLE ?? 'Titel';
const PROPERTY_DAY = process.env.NOTION_UNITS_PROP_DAY ?? 'Day';
const PROPERTY_WEEK = process.env.NOTION_UNITS_PROP_WEEK ?? 'Woche';
const PROPERTY_WORDS = process.env.NOTION_UNITS_PROP_WORDS ?? 'Words';

const OUTPUT_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../apps/web/public/data/units.json'
);

const PARAGRAPH_BLOCKS = new Set([
  'paragraph',
  'heading_1',
  'heading_2',
  'heading_3',
  'bulleted_list_item',
  'numbered_list_item'
]);
const EXAMPLE_BLOCKS = new Set(['quote', 'callout', 'code']);

export function plainText(richText) {
  return (richText ?? []).map((fragment) => fragment.plain_text).join('');
}

/** Maps one Notion block to a TheoryBlock, or null when unsupported/empty. */
export function mapBlockToTheory(block) {
  const kind = PARAGRAPH_BLOCKS.has(block.type)
    ? 'paragraph'
    : EXAMPLE_BLOCKS.has(block.type)
      ? 'example'
      : null;
  if (!kind) return null;
  const text = plainText(block[block.type]?.rich_text).trim();
  return text ? { type: kind, text } : null;
}

export function mapBlocksToTheory(blocks) {
  return blocks.map(mapBlockToTheory).filter(Boolean);
}

export function readNumber(property) {
  if (property?.type === 'number') return property.number;
  const text = plainText(property?.rich_text ?? property?.title);
  const n = Number.parseInt(text, 10);
  return Number.isNaN(n) ? null : n;
}

/** Maps a Unit DB page (+ its already-mapped body) to a Unit. */
export function mapPageToUnit(page, grammarSummary, wordIds) {
  const p = page.properties;
  const day = readNumber(p[PROPERTY_DAY]);
  if (!Number.isInteger(day) || day <= 0) {
    throw new Error(`Page ${page.id}: property "${PROPERTY_DAY}" must be a positive number`);
  }
  const week = readNumber(p[PROPERTY_WEEK]) ?? Math.ceil(day / 7);
  return {
    id: `day-${day}`,
    day,
    week,
    title: plainText(p[PROPERTY_TITLE]?.title).trim(),
    grammarSummary,
    wordIds: wordIds ?? (p[PROPERTY_WORDS]?.relation ?? []).map((r) => r.id)
  };
}

export const sortUnits = (units) => [...units].sort((a, b) => a.day - b.day);

/** Returns readable errors for the built units (shape, unique id/day). */
export function validateSyncedUnits(units) {
  const errors = [];
  const ids = new Set();
  const days = new Set();
  units.forEach((unit, i) => {
    errors.push(...validateUnit(unit, `unit #${i + 1}`));
    if (ids.has(unit.id)) errors.push(`duplicate unit id "${unit.id}"`);
    if (days.has(unit.day)) errors.push(`duplicate day ${unit.day}`);
    ids.add(unit.id);
    days.add(unit.day);
  });
  return errors;
}

/** Collects every item of a cursor-paginated Notion list endpoint. */
export async function paginate(fetchPage) {
  const results = [];
  let cursor;
  do {
    const response = await fetchPage(cursor);
    results.push(...response.results);
    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return results;
}

const RELATION_INLINE_LIMIT = 25;

/** Full relation ids; falls back to the paginated property endpoint when the inline list is truncated. */
export async function fetchRelationIds(notion, page, propertyName = PROPERTY_WORDS) {
  const property = page.properties[propertyName];
  const inline = (property?.relation ?? []).map((r) => r.id);
  // has_more is not in the SDK types; inline lists are capped at 25, so a full list is treated as truncated too.
  if (!property?.has_more && inline.length < RELATION_INLINE_LIMIT) return inline;
  const items = await paginate((cursor) =>
    notion.pages.properties.retrieve({ page_id: page.id, property_id: property.id, start_cursor: cursor })
  );
  return items.map((item) => item.relation.id);
}

const MAX_BLOCK_DEPTH = 4;

/** Reads a page body, recursing into blocks with children (flattened in document order). */
export async function fetchTheory(notion, blockId, depth = 0) {
  const blocks = await paginate((cursor) => notion.blocks.children.list({ block_id: blockId, start_cursor: cursor }));
  const theory = [];
  for (const block of blocks) {
    const mapped = mapBlockToTheory(block);
    if (mapped) theory.push(mapped);
    if (block.has_children && depth + 1 < MAX_BLOCK_DEPTH) {
      theory.push(...(await fetchTheory(notion, block.id, depth + 1)));
    }
  }
  return theory;
}

export async function buildUnits(notion, pages) {
  const units = [];
  for (const page of pages) {
    const [theory, wordIds] = await Promise.all([fetchTheory(notion, page.id), fetchRelationIds(notion, page)]);
    units.push(mapPageToUnit(page, theory, wordIds));
  }
  return sortUnits(units);
}

async function main() {
  const NOTION_TOKEN = process.env.NOTION_TOKEN;
  const DATABASE_ID = process.env.NOTION_UNITS_DATABASE_ID;
  if (!NOTION_TOKEN || !DATABASE_ID) {
    console.error(
      'Missing NOTION_TOKEN or NOTION_UNITS_DATABASE_ID.\n' +
        'Copy .env.example to .env, fill them in, then run again.'
    );
    process.exit(1);
  }
  const notion = new Client({ auth: NOTION_TOKEN });

  const database = await notion.databases.retrieve({ database_id: DATABASE_ID });
  const dataSourceId = database.data_sources[0]?.id;
  if (!dataSourceId) throw new Error(`Database ${DATABASE_ID} has no data sources to query.`);

  const pages = await paginate((cursor) =>
    notion.dataSources.query({ data_source_id: dataSourceId, start_cursor: cursor })
  );
  const units = await buildUnits(notion, pages);

  const errors = validateSyncedUnits(units);
  if (errors.length > 0) {
    console.error(`Synced units are invalid (${errors.length}); units.json NOT written:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(units, null, 2) + '\n');
  console.log(`Synced ${units.length} units to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
  console.log('Run pnpm validate:data to check the result against words.json and exercises.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
