import type { CanDeactivateFn } from '@angular/router';

import type { WordEditor } from './word-editor';

/** Also asks between two words: the editor stays, but its text is replaced. */
export const keepUnsavedChanges: CanDeactivateFn<WordEditor> = (editor) => editor.canLeave();
