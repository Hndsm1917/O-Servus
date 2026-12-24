/**
 * jsdom has <dialog> but not showModal() and close(). Opens and closes the
 * element and fires "close"; the focus trap, Esc and focus return belong to the
 * browser and are checked there.
 *
 * A browser fires "close" a moment later. If the drawer is removed in between,
 * nobody hears it: `reportsClose: false` plays that case.
 */
export function stubDialog({ reportsClose = true } = {}): void {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    if (reportsClose) this.dispatchEvent(new Event('close'));
  };
}
