import { computed, type Signal, signal, untracked, type WritableSignal } from '@angular/core';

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
  /** False while the last change is only in memory. */
  readonly saved: Signal<boolean>;
  /**
   * A change that is worth nothing unless it is stored. Returns false and changes
   * nothing when it cannot be written.
   */
  tryUpdate(updater: (value: T) => T): boolean;
}

/** One entry for every signal with changes that could not be written: how to try again. */
const unsaved = signal<ReadonlySet<() => void>>(new Set());

/**
 * False while something is only in memory, because the browser is full or stores
 * nothing. It would be gone after a reload, so the page has to say so.
 */
export const allSaved = computed(() => unsaved().size === 0);

/** For specs: the signals of one test must not write into the next. */
export function forgetUnsaved(): void {
  unsaved.set(new Set());
}

let retrying = false;

/** Any change of the storage, here or in another tab, may have made room. */
function retryUnsaved(): void {
  if (retrying) return;

  retrying = true;
  for (const retry of untracked(unsaved)) retry();
  retrying = false;
}
window.addEventListener('storage', retryUnsaved);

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
 * (jsdom, private mode, full quota): a change that cannot be written stays in
 * memory and is written as soon as there is room. Until then `saved` is false.
 *
 * Call it in a field initialiser of a root service, like `signal()`.
 */
export function persistedSignal<T>(key: string, options: PersistedSignalOptions<T>): PersistedSignal<T> {
  /** What this tab read or wrote last. */
  let known = readStorage(key);
  /** The changes since then that could not be written, in their order. */
  let pending: ((value: T) => T)[] = [];
  const state = signal<T>(parsed(known, options) ?? options.fallback);
  const set = state.set.bind(state);

  /**
   * Takes over what another tab has stored, and makes the unsaved changes of this
   * one again on top of it. Nothing stored, or nothing readable, is no reason to
   * give up what is in memory.
   */
  const catchUp = (): void => {
    const raw = readStorage(key);
    const value = raw === known ? undefined : parsed(raw, options);
    if (value === undefined) return;
    known = raw;
    set(pending.reduce<T>((current, change) => change(current), value));
  };

  const write = (value: T): boolean => {
    const raw = options.serialize(value);
    if (!writeStorage(key, raw)) return false;

    known = raw;
    pending = [];
    unsaved.update((all) => (all.has(retry) ? new Set([...all].filter((item) => item !== retry)) : all));
    retryUnsaved();
    return true;
  };

  const retry = (): void => {
    if (options.shared) catchUp();
    write(untracked(state));
  };

  const change = (updater: (value: T) => T): void => {
    const value = updater(untracked(state));
    set(value);
    if (write(value)) return;

    pending.push(updater);
    unsaved.update((all) => new Set([...all, retry]));
  };

  // Lives as long as the page, like the root services that create these signals.
  if (options.shared) {
    window.addEventListener('storage', (event) => {
      if (event.key === key) catchUp();
    });
  }

  return Object.assign(state, {
    set: (value: T): void => change(() => value),
    update: (updater: (value: T) => T): void => {
      if (options.shared) catchUp();
      change(updater);
    },
    tryUpdate: (updater: (value: T) => T): boolean => {
      if (options.shared) catchUp();
      const value = updater(untracked(state));
      if (!write(value)) return false;

      set(value);
      return true;
    },
    saved: computed(() => !unsaved().has(retry))
  });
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
