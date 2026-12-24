/** What a visitor fills in on the landing form. */
export interface SignupDraft {
  name: string;
  email: string;
  message: string;
}

export interface Signup extends SignupDraft {
  id: string;
  /** Keep it: after the launch this is what tells the early sign-ups apart. */
  createdAt: string;
  /** Locale the page was shown in — useful once translations land. */
  locale: string;
}

/**
 * Collected sign-ups as one JSON document, mirroring the playlists store: the
 * shape is what an API would return, so moving off the browser is a change of
 * transport rather than a change of data.
 */
export interface SignupsDocument {
  version: 1;
  signups: Signup[];
}

export function emptySignupsDocument(): SignupsDocument {
  return { version: 1, signups: [] };
}

/**
 * Deliberately loose: the only honest client-side check is "could this
 * plausibly be an address". Anything stricter rejects real addresses
 * (new TLDs, plus-tags, unicode) and annoys the people we most want to keep.
 */
export function isPlausibleEmail(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && !trimmed.includes('..');
}
