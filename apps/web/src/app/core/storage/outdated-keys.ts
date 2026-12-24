import { removeStorage } from './persisted-signal';

/** Keys of earlier versions that nothing reads any more. */
const OUTDATED_KEYS = [
  // Progress of the first course, up to v0.2.0.
  'o-servus-exercise-progress'
];

/** The privacy page lists what is stored, so nothing else may stay behind. */
export function removeOutdatedKeys(): void {
  for (const key of OUTDATED_KEYS) removeStorage(key);
}
