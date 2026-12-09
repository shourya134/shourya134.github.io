import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RevealDirective } from './reveal.directive';
import { ScrollService } from '../services/scroll.service';

@Component({ template: '<h2 appReveal>Title</h2>' })
class HostComponent {}

describe('RevealDirective', () => {
  function create(reduced: boolean): HTMLElement {
    TestBed.configureTestingModule({
      declarations: [HostComponent, RevealDirective],
      providers: [{ provide: ScrollService, useValue: { reducedMotion: reduced } }],
    });
    const fixture: ComponentFixture<HostComponent> = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('h2');
  }

  it('hides the element until it scrolls into view', () => {
    expect(create(false).style.clipPath).toContain('inset');
  });

  it('leaves the element visible with reduced motion', () => {
    expect(create(true).style.clipPath).toBe('');
  });
});
