/**
 * jsdom has <dialog> but not showModal() and close(). Opens and closes the
 * element and fires "close"; the focus trap, Esc and focus return belong to the
 * browser and are checked there.
 */
export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}
