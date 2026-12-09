import { TestBed } from '@angular/core/testing';
import { ScrollService } from './scroll.service';

describe('ScrollService', () => {
  let service: ScrollService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ScrollService);
  });

  it('can be initialised twice without error', () => {
    expect(() => {
      service.init();
      service.init();
    }).not.toThrow();
  });

  it('scrollTo ignores a selector that matches nothing', () => {
    expect(() => service.scrollTo('#does-not-exist')).not.toThrow();
  });
});
