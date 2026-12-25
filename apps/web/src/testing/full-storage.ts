import { vi } from 'vitest';

/** A browser without room: every write fails until `makeRoom` is called. */
export function fillStorage(): { makeRoom: () => void } {
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });
  return { makeRoom: () => setItem.mockRestore() };
}
