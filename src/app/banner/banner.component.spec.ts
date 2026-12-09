import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BannerComponent } from './banner.component';
import { createCloth, stepCloth } from './cloth-toy';

describe('BannerComponent', () => {
  let fixture: ComponentFixture<BannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [BannerComponent] }).compileComponents();
    fixture = TestBed.createComponent(BannerComponent);
    fixture.detectChanges();
  });

  it('renders the name, a contact link and the cloth canvas', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Sharma');
    expect(el.querySelector('a[href="#contact"]')).toBeTruthy();
    expect(el.querySelector('canvas')).toBeTruthy();
  });

  it('destroys cleanly', () => {
    expect(() => fixture.destroy()).not.toThrow();
  });
});

describe('cloth simulation', () => {
  it('keeps pinned nodes fixed and lets free nodes sag without blowing up', () => {
    const cloth = createCloth(10, 6, 300, 200);
    const pinned = cloth.nodes.filter((n) => n.pinned).map((n) => ({ x: n.x, y: n.y }));
    const lowest = cloth.nodes[cloth.nodes.length - 1];
    const startY = lowest.y;

    for (let i = 0; i < 120; i++) stepCloth(cloth, 1 / 60);

    cloth.nodes.filter((n) => n.pinned).forEach((n, i) => expect(n).toEqual(jasmine.objectContaining(pinned[i])));
    expect(lowest.y).toBeGreaterThan(startY);
    expect(cloth.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))).toBeTrue();
  });
});
