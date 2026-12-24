import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../testing/axe';
import { LocaleService } from '../../../core/i18n/locale.service';
import { SignupsService } from '../signups.service';
import { SignupForm } from './signup-form';

describe('SignupForm', () => {
  let fixture: ComponentFixture<SignupForm>;
  let host: HTMLElement;

  const field = (id: string): HTMLInputElement => host.querySelector<HTMLInputElement>(`#${id}`)!;
  const type = (id: string, value: string): void => {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input'));
  };
  const texts = () => TestBed.inject(LocaleService).t().landing.signup;
  const submit = async (): Promise<void> => {
    host.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    fixture = TestBed.createComponent(SignupForm);
    host = fixture.nativeElement as HTMLElement;
    // Focus only moves inside the document.
    document.body.append(host);
    await fixture.whenStable();
  });

  afterEach(() => host.remove());

  it('should name the missing fields and move focus to the first one', async () => {
    await submit();

    expect(field('signup-name').getAttribute('aria-describedby')).toBe('signup-name-error');
    expect(field('signup-email').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement?.id).toBe('signup-name');
    expect(TestBed.inject(SignupsService).signups()).toHaveLength(0);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('should move focus to the email when only the email is wrong', async () => {
    type('signup-name', 'Anna');
    type('signup-email', 'anna@');
    await submit();

    expect(field('signup-name').getAttribute('aria-invalid')).toBeNull();
    expect(document.activeElement?.id).toBe('signup-email');
  });

  it('should put errors into live regions that were there before them', async () => {
    const live = [...host.querySelectorAll('[aria-live="polite"]')];
    expect(live.map((region) => region.textContent)).toEqual(['', '', '']);

    await submit();

    expect(live[0].querySelector('#signup-name-error')).not.toBeNull();
    expect(live[1].querySelector('#signup-email-error')).not.toBeNull();
  });

  it('should finish quietly when the visitor leaves during the request', async () => {
    let finish = (): void => undefined;
    vi.spyOn(TestBed.inject(SignupsService), 'submit').mockReturnValue(
      new Promise<never>((resolve) => (finish = resolve as () => void))
    );
    type('signup-name', 'Anna');
    type('signup-email', 'anna@example.com');
    const pending = fixture.componentInstance['submit']();
    fixture.destroy();
    finish();

    await expect(pending).resolves.toBeUndefined();
  });

  it('should say before and after that the form is not connected yet', () => {
    expect(host.textContent).toContain(texts().notConnected);
    expect(host.textContent).not.toContain(texts().privacy);
  });

  it('should keep the form and offer another try when the request fails', async () => {
    const send = vi.spyOn(TestBed.inject(SignupsService), 'submit').mockResolvedValue('failed');
    type('signup-name', 'Anna');
    type('signup-email', 'anna@example.com');
    host.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
    await submit();
    await fixture.whenStable();

    expect(host.textContent).toContain(texts().errorSend);
    expect(host.querySelector('.signup-form__done')).toBeNull();
    expect(field('signup-email').value).toBe('anna@example.com');
    expect(document.activeElement?.getAttribute('type')).toBe('submit');

    send.mockResolvedValue('sent');
    await submit();
    await fixture.whenStable();

    expect(host.querySelector('.signup-form__done')).not.toBeNull();
  });

  it('should store a valid sign-up and move focus to the thank-you', async () => {
    type('signup-name', 'Anna');
    type('signup-email', 'anna@example.com');
    await submit();
    await fixture.whenStable();

    expect(TestBed.inject(SignupsService).signups()).toHaveLength(1);
    // Nobody has received it yet, so the form must not promise a place on a list.
    expect(host.textContent).toContain(texts().storedText);
    expect(host.textContent).not.toContain(texts().successHeading);
    expect(document.activeElement?.className).toContain('signup-form__done-title');
    expect(await axeViolations(host)).toEqual([]);

    host.querySelector('button')?.click();
    await fixture.whenStable();

    expect(document.activeElement?.id).toBe('signup-name');
  });
});

describe('SignupForm with an endpoint', () => {
  it('should promise one email and a place on the list', async () => {
    const service = { hasRemoteEndpoint: true, submit: () => Promise.resolve('sent') };
    TestBed.configureTestingModule({ providers: [{ provide: SignupsService, useValue: service }] });
    const fixture = TestBed.createComponent(SignupForm);
    const host = fixture.nativeElement as HTMLElement;
    const texts = TestBed.inject(LocaleService).t().landing.signup;
    await fixture.whenStable();

    expect(host.textContent).toContain(texts.privacy);
    expect(host.textContent).not.toContain(texts.notConnected);

    fixture.componentInstance['name'].set('Anna');
    fixture.componentInstance['email'].set('anna@example.com');
    await fixture.componentInstance['submit']();
    await fixture.whenStable();

    expect(host.textContent).toContain(texts.successHeading);
    expect(host.textContent).not.toContain(texts.storedText);
  });
});
