import type { Params } from '@angular/router';
import type { DeckKind, DeckRef, TrainerMode } from '@o-servus/shared';

/** Address of a training session, for `routerLink`. */
export function deckLink({ kind, id }: DeckRef): [string, DeckKind, string] {
  return ['/learning/train', kind, id];
}

/** Translation is what a session starts with anyway. */
export function deckParams(mode: TrainerMode): Params | null {
  return mode === 'translation' ? null : { mode };
}
