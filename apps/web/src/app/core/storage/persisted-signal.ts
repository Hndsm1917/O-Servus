import { type Signal, signal, untracked, type WritableSignal } from '@angular/core';

export interface PersistedSignalOptions<T> {
  /** Used when nothing is stored, the stored value is invalid, or storage throws. */
  fallback: T;
  /** Turns the stored string into a value. Throw or return `undefined` to reject it. */
  parse: (raw: string) => T | undefined;
  /** Turns a value into the string that is stored. */
  serialize: (value: T) => string;
  /**
   * For data that several tabs change and that exists nowhere else: `update`
   * starts from what is stored now and not from what this tab once read, and an
   * open tab follows the others. `set` still replaces everything.
   */
  shared?: boolean;
}

export interface PersistedSignal<T> extends WritableSignal<T> {
  /**
   * False when the last change could not be written and is only in memory. For
   * data that exists nowhere else the page has to say so. The next change that
   * can be written saves everything.
   */
  readonly saved: Signal<boolean>;
}

/** Reads a raw string; `null` when missing or when storage is unavailable. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Reads a value once; `undefined` when it is missing or cannot be read. */
export function readStored<T>(key: string, options: Pick<PersistedSignalOptions<T>, 'parse'>): T | undefined {
  return parsed(readStorage(key), options);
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
): PersistedSignal<T> {
  /** What this tab read or wrote last. */
  let known = readStorage(key);
  const state = signal<T>(parsed(known, options) ?? options.fallback);
  const set = state.set.bind(state);
  const saved = signal(true);

  /** Nothing stored, or nothing readable, is no reason to give up what is in memory. */
  const catchUp = (): void => {
    const raw = readStorage(key);
    const value = raw === known ? undefined : parsed(raw, options);
    if (value === undefined) return;
    known = raw;
    set(value);
  };

  state.set = (value: T): void => {
    set(value);
    const raw = options.serialize(value);
    saved.set(writeStorage(key, raw));
    if (untracked(saved)) known = raw;
  };
  state.update = (updater: (value: T) => T): void => {
    if (options.shared) catchUp();
    state.set(updater(untracked(state)));
  };

  // Lives as long as the page, like the root services that create these signals.
  if (options.shared) {
    window.addEventListener('storage', (event) => {
      if (event.key === key) catchUp();
    });
  }
  return Object.assign(state, { saved: saved.asReadonly() });
}

function parsed<T>(raw: string | null, { parse }: Pick<PersistedSignalOptions<T>, 'parse'>): T | undefined {
  if (raw === null) return undefined;

  try {
    return parse(raw);
  } catch {
    return undefined;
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
