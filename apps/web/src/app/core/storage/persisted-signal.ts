import { signal, untracked, type WritableSignal } from '@angular/core';

export interface PersistedSignalOptions<T> {
  /** Used when nothing is stored, the stored value is invalid, or storage throws. */
  fallback: T;
  /** Turns the stored string into a value. Throw or return `undefined` to reject it. */
  parse: (raw: string) => T | undefined;
  /** Turns a value into the string that is stored. */
  serialize: (value: T) => string;
}

/** Reads a raw string; `null` when missing or when storage is unavailable. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes a raw string; returns false when storage is unavailable or full. */
export function writeStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Removes a key; without storage there is nothing to remove. */
export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Private mode or blocked storage.
  }
}

/**
 * A writable signal backed by localStorage: read once at creation, written
 * synchronously on every `set` / `update`. Every storage access is guarded
 * (jsdom, private mode, full quota), so a failure only costs persistence —
 * the in-memory state keeps working for the session.
 *
 * Call it in a field initialiser of a root service, like `signal()`.
 */
export function persistedSignal<T>(
  key: string,
  options: PersistedSignalOptions<T>
): WritableSignal<T> {
  const state = signal<T>(read(key, options));
  const set = state.set.bind(state);

  state.set = (value: T): void => {
    set(value);
    writeStorage(key, options.serialize(value));
  };
  state.update = (updater: (value: T) => T): void => state.set(updater(untracked(state)));

  return state;
}

function read<T>(key: string, { fallback, parse }: PersistedSignalOptions<T>): T {
  const raw = readStorage(key);
  if (raw === null) return fallback;

  try {
    return parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Ready-made codecs for the shapes the app stores. */
export const storageCodecs = {
  /** A set of ids stored as a JSON array of strings. */
  stringSet: {
    parse: (raw: string): ReadonlySet<string> | undefined => {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return undefined;
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    },
    serialize: (value: ReadonlySet<string>): string => JSON.stringify(Array.from(value))
  },
  /** A plain string restricted to a known list of values. */
  oneOf: <T extends string>(allowed: readonly T[]) => ({
    parse: (raw: string): T | undefined => allowed.find((item) => item === raw),
    serialize: (value: T): string => value
  })
};
