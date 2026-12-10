import { TestBed } from '@angular/core/testing';
import { ScrollService } from './scroll.service';

describe('ScrollService', () => {
  it('locks and unlocks page scroll', () => {
    const service = TestBed.inject(ScrollService);
    service.setPaused(true);
    expect(document.body.style.overflow).toBe('hidden');
    service.setPaused(false);
    expect(document.body.style.overflow).toBe('');
  });
});
