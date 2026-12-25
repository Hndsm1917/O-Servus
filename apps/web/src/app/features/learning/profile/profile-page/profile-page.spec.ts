import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../../testing/axe';
import { UserLevelService } from '../../lexicon/user-level.service';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  let fixture: ComponentFixture<ProfilePage>;
  let host: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    fixture = TestBed.createComponent(ProfilePage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should set the level that was chosen', async () => {
    const inputs = [...host.querySelectorAll('input')];
    expect(inputs.map((input) => input.checked)).toEqual([false, true, false, false, false]);

    inputs[2].click();
    await fixture.whenStable();

    expect(TestBed.inject(UserLevelService).level()).toBe('B1');
  });

  it('should hold the settings that used to be in the menu', async () => {
    const press = async (text: string): Promise<void> => {
      [...host.querySelectorAll('button')].find((button) => button.textContent?.trim() === text)?.click();
      await fixture.whenStable();
    };

    const theme = (): string | null => document.documentElement.getAttribute('data-theme');
    const before = theme();
    await press('Dark');
    expect(theme()).not.toBe(before);
    await press('Dark');
    expect(theme()).toBe(before);

    await press('Contrast');
    expect(document.documentElement.getAttribute('data-contrast')).toBe('high');
    await press('Contrast');
    expect(document.documentElement.getAttribute('data-contrast')).toBeNull();

    await press('DE');
    expect(host.querySelector('h1')?.textContent).toBe('Profil');
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  });
});
