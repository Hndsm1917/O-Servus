import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { axeViolations } from '../../../../../testing/axe';
import { LandingLayout } from './landing-layout';

describe('LandingLayout', () => {
  let component: LandingLayout;
  let fixture: ComponentFixture<LandingLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingLayout],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(LandingLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should put the whole page on the landing surface', async () => {
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-surface="landing"] app-header')).not.toBeNull();
    expect(host.querySelector('[data-surface="landing"] app-footer')).not.toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });
});
