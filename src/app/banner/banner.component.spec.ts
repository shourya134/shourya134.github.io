import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BannerComponent } from './banner.component';
import { groundAt, heightAt, project, View } from './backdrop';

describe('BannerComponent', () => {
  let fixture: ComponentFixture<BannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [BannerComponent] }).compileComponents();
    fixture = TestBed.createComponent(BannerComponent);
    fixture.detectChanges();
  });

  it('renders the name, a contact link and the backdrop canvas', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Sharma');
    expect(el.querySelector('a[href="#contact"]')).toBeTruthy();
    expect(el.querySelector('canvas')).toBeTruthy();
  });

  it('destroys cleanly', () => {
    expect(() => fixture.destroy()).not.toThrow();
  });
});


describe('3D backdrop', () => {
  const view: View = { w: 1200, h: 800, f: 720, pitch: 0.2, yaw: 0.15 };

  it('finds the ground point under the screen point it projects to', () => {
    const [sx, sy] = project(3, 0, 10, view);
    const [x, z] = groundAt(sx, sy, view)!;
    expect(x).toBeCloseTo(3, 6);
    expect(z).toBeCloseTo(10, 6);
  });

  it('puts the sky above the horizon and farther ground nearer the horizon', () => {
    expect(groundAt(600, 0, view)).toBeUndefined(); // top of the screen looks above the horizon
    const near = project(0, 0, 4, view)[1];
    const far = project(0, 0, 30, view)[1];
    expect(far).toBeLessThan(near); // receding rows climb the screen
    expect(project(0, 0, 14, { ...view, yaw: 0 })[0]).toBeCloseTo(600, 6); // straight ahead sits on the centre line
  });

  it('raises the ground most under the cursor', () => {
    const swell = { x: 2, z: 8, height: 1 };
    const flat = { ...swell, height: 0 };
    const lift = (x: number, z: number) => heightAt(x, z, 0, swell) - heightAt(x, z, 0, flat);
    expect(lift(2, 8)).toBeCloseTo(1, 6);
    expect(lift(3, 8)).toBeLessThan(1);
    expect(lift(8, 8)).toBeLessThan(0.01);
  });
});
