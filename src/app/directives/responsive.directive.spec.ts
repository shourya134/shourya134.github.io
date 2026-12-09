import { ElementRef } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { of } from 'rxjs';
import { ResponsiveDirective } from './responsive.directive';

describe('ResponsiveDirective', () => {
  it('adds the pc class on a web-landscape viewport', () => {
    const el = document.createElement('div');
    const observer = { observe: () => of({ matches: true, breakpoints: { [Breakpoints.WebLandscape]: true } }) };
    new ResponsiveDirective(new ElementRef(el), observer as unknown as BreakpointObserver);
    expect(el.classList.contains('pc')).toBeTrue();
  });
});
