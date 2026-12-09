import { ElementRef } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';
import { ResponsiveDirective } from './responsive.directive';

describe('ResponsiveDirective', () => {
  it('adds pc on desktop sizes, removes it otherwise, and stops listening when destroyed', () => {
    const el = document.createElement('div');
    const state = new BehaviorSubject({ matches: true, breakpoints: {} });
    const observer = { observe: () => state };
    const directive = new ResponsiveDirective(new ElementRef(el), observer as unknown as BreakpointObserver);

    expect(el.classList.contains('pc')).toBeTrue();

    state.next({ matches: false, breakpoints: {} }); // e.g. a tablet
    expect(el.classList.contains('pc')).toBeFalse();

    directive.ngOnDestroy();
    state.next({ matches: true, breakpoints: {} });
    expect(el.classList.contains('pc')).toBeFalse();
  });
});
