import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { ScrollTo } from './scroll-to.directive';

@Component({
  imports: [ScrollTo],
  template: `
    <a href="#here" appScrollTo="here">Here</a>
    <a href="#elsewhere" appScrollTo="elsewhere">Elsewhere</a>
    <section id="here" tabindex="-1"></section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class Host {}

describe('ScrollTo', () => {
  let host: HTMLElement;
  const click = (href: string, init: MouseEventInit = {}): MouseEvent => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    host.querySelector(`a[href="${href}"]`)?.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    // jsdom has no layout.
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => host.remove());

  it('should move focus and scroll to an element on this page', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

    expect(click('#here').defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('here');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should go to the landing without a reload when the element is not here', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    expect(click('#elsewhere').defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledWith(['/'], { fragment: 'elsewhere' });
  });

  it('should leave a click that opens a new tab alone', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

    expect(click('#elsewhere', { metaKey: true }).defaultPrevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});
