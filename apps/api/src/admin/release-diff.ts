import { isDeepStrictEqual } from 'node:util';
import type { Change, ChangeSet } from '@o-servus/shared';

/** Compares two lists by id; `ignore` names fields that do not count as a change. */
export function diffById<T extends { id: string }>(
  before: T[],
  after: T[],
  ignore: (keyof T & string)[] = [],
): ChangeSet<T> {
  const old = new Map(before.map((item) => [item.id, item]));
  const ids = new Set(after.map(({ id }) => id));
  const changed: Change<T>[] = [];

  for (const item of after) {
    const previous = old.get(item.id);
    if (!previous) continue;
    const keys = new Set([...Object.keys(previous), ...Object.keys(item)] as (keyof T & string)[]);
    const fields = [...keys].filter(
      (key) => !ignore.includes(key) && !isDeepStrictEqual(previous[key], item[key]),
    );
    if (fields.length > 0) changed.push({ before: previous, after: item, fields });
  }
  return {
    added: after.filter(({ id }) => !old.has(id)),
    changed,
    removed: before.filter(({ id }) => !ids.has(id)),
  };
}

export function isEmpty({ added, changed, removed }: ChangeSet<unknown>): boolean {
  return added.length + changed.length + removed.length === 0;
}
