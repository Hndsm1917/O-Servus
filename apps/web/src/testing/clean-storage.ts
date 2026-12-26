import { afterEach } from 'vitest';

import { forgetUnsaved } from '../app/core/storage';

// Spec files share a worker and with it the browser storage. What one test leaves
// behind, German menus for example, would decide how the next file ends.
afterEach(() => {
  forgetUnsaved();
  localStorage.clear();
});
