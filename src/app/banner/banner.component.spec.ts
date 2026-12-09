import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BannerComponent } from './banner.component';
import { fibonacciSphere } from './hero-scene';

describe('BannerComponent', () => {
  let fixture: ComponentFixture<BannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [BannerComponent] }).compileComponents();
    fixture = TestBed.createComponent(BannerComponent);
    fixture.detectChanges();
  });

  it('renders the name and a contact link', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Sharma');
    expect(el.querySelector('a[href="#contact"]')).toBeTruthy();
  });

  it('destroys cleanly before the 3D chunk has loaded', () => {
    expect(() => fixture.destroy()).not.toThrow();
  });
});

describe('fibonacciSphere', () => {
  it('returns x, y, z for every point and stays near the requested radius', () => {
    const pts = fibonacciSphere(500, 2);
    expect(pts.length).toBe(1500);
    for (let i = 0; i < pts.length; i += 3) {
      const r = Math.hypot(pts[i], pts[i + 1], pts[i + 2]);
      expect(r).toBeGreaterThan(2 * 0.93);
      expect(r).toBeLessThan(2 * 1.07);
    }
  });
});
