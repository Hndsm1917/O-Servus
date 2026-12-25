import type { ComponentFixture } from '@angular/core/testing';

/** An answer reaches the page through a few promises that `whenStable` does not know about. */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}
