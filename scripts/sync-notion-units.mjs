// Snapshots a Notion "Units" database into apps/web/public/data/units.json (pnpm sync:units).
// Modelled on sync-notion-words.mjs; the token only lives in this Node process / .env.
//
// ASSUMPTIONS about the Units DB (override names via .env):
//   - one page per day; title property "Titel" (NOTION_UNITS_PROP_TITLE)
//   - number property "Day" (NOTION_UNITS_PROP_DAY), number property "Woche" (NOTION_UNITS_PROP_WEEK)
//   - relation property "Words" (NOTION_UNITS_PROP_WORDS) pointing at the Words DB; the related
//     page ids are exactly the ids in words.json (sync-notion-words uses page.id as Word.id)
//   - the page BODY is the theory: paragraph / heading / list items -> {type:'paragraph'};
//     quote / callout / code -> {type:'example'}. Other block types are ignored.
//   - unit id is "day-<Day>" to match exercises/day-N.json
import { Client } from '@notionhq/client';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

function readNumber(property) {
  if (property?.type === 'number') return property.number;
  const text = plainText(property?.rich_text ?? property?.title);
  const n = Number.parseInt(text, 10);
  return Number.isNaN(n) ? null : n;
}

/** Maps a Unit DB page (+ its already-mapped body) to a Unit. */
export function mapPageToUnit(page, grammarSummary) {
  const p = page.properties;
  const day = readNumber(p[PROPERTY_DAY]);
  if (!Number.isInteger(day) || day <= 0) {
    throw new Error(`Page ${page.id}: property "${PROPERTY_DAY}" must be a positive number`);
  }
  const week = readNumber(p[PROPERTY_WEEK]) ?? Math.ceil(day / 5);
  return {
    id: `day-${day}`,
    day,
    week,
    title: plainText(p[PROPERTY_TITLE]?.title).trim(),
    grammarSummary,
    wordIds: (p[PROPERTY_WORDS]?.relation ?? []).map((r) => r.id)
  };
}

export const sortUnits = (units) => [...units].sort((a, b) => a.day - b.day);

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

  const paginate = async (fetchPage) => {
    const results = [];
    let cursor;
    do {
      const response = await fetchPage(cursor);
      results.push(...response.results);
      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);
    return results;
  };

  const pages = await paginate((cursor) =>
    notion.dataSources.query({ data_source_id: dataSourceId, start_cursor: cursor })
  );

  const units = [];
  for (const page of pages) {
    const blocks = await paginate((cursor) =>
      notion.blocks.children.list({ block_id: page.id, start_cursor: cursor })
    );
    units.push(mapPageToUnit(page, mapBlocksToTheory(blocks)));
  }

  const sorted = sortUnits(units);
  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`Synced ${sorted.length} units to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
  console.log('Run pnpm validate:data to check the result against words.json and exercises.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
