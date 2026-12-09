# Portfolio modernization: Swiss editorial + one light 3D hero

## Context
The site is an Angular 15 single-page portfolio (stacked components, no routing, `docs/` output for GitHub Pages). Goal: a more interactive but professional look. Chosen direction: **Swiss editorial** (strict grid, one typeface, 2-3 colours, restrained motion) with **one lightweight 3D hero**. Hosted on GitHub Pages (static only, `docs/` output).

## Progress
- [x] Step 0: dependencies, router removal, spec fix, design tokens
- [x] Step 1: `ScrollService` + `reveal` directive
- [x] Step 2: `NavMenuComponent`
- [ ] Step 3: `BannerComponent` (3D hero)
- [ ] Step 4: `PersonalInfoComponent` (about)
- [ ] Step 5: `SkillsComponent`
- [ ] Step 6: `ProjectsComponent`
- [ ] Step 7: `WorkExpComponent` and `EducationComponent`
- [ ] Step 8: `ContactComponent` and footer
- [ ] Step 9: polish, remove `boxicons` and the Google Fonts import, deploy

## Dependency changes
Added (done in step 0)
- `gsap`: scroll reveals, text reveals, hero timeline (ScrollTrigger ships in the same package).
- `lenis`: smooth scroll, wired manually in a service (no Angular wrapper).
- `three@0.160.0` + `@types/three@0.160.0`: hero only, pinned for TypeScript 4.9. Named imports only, lazy-loaded chunk.
- `@fontsource-variable/instrument-sans`: one self-hosted variable font.

Removed
- Done: `@angular/router`, `@angular/animations`, `app-routing.module.ts`.
- Pending (step 9): `boxicons`, replaced by inline SVGs once every component is migrated.

Kept: `@angular/cdk` (BreakpointObserver for `ResponsiveDirective`), `angular-cli-ghpages`, Karma/Jasmine.

## Codebase audit findings
- `boxicons` is loaded from unpkg twice (JS + CSS in `index.html`) plus a stray `<script>` in `nav-menu.component.html:1`. Icons are used in nav-menu, skills, projects and contact.
- `PersonalInfoComponent` is not declared or used. Fold its content into the new About section.
- Page order and nav order differ. The redesign uses one order for both.
- Content bugs to fix during migration: broken `</div>` nesting in `projects.component.html`, the `vvww.projectivedynamics.org` URL, "JASON API", the bank-teller project description, education `duration` set to "Toronto, ON", inconsistent skill levels. Progress bars are dropped; skills become grouped lists.
- `ResponsiveDirective` never unsubscribes, and tablet/landscape widths keep a stale `pc` class. Fix with `takeUntil`/`DestroyRef` and a single `matches` toggle.
- Specs were not green (`responsive.directive.spec.ts` calls the constructor with no args). Fix as each component is touched. `app.component.spec.ts` is already fixed.
- Assets: `favicon.png` is 201 KB and `profil_pic-removebg-preview.png` is 304 KB. Resize/convert to WebP. `image.jpg` and `newng.jpg` are unused. No resume PDF exists.
- Fonts: the Google Fonts `@import` (Inter + Poppins) in `styles.css` is replaced by the self-hosted font in step 9.
- The contact section publishes two personal phone numbers. Decision: remove them; show email, LinkedIn and GitHub only.

## Design tokens (in `src/styles.css`, `--sw-` prefix)
- Colours: paper `#EFEFEC`, ink `#000000`, mute `#77776F`, signal `#FF3B00` (the single accent).
- Type: Instrument Sans Variable, fluid scale `--sw-step-0` to `--sw-step-3`.
- Layout: 12-column `.sw-grid`, `--sw-gutter`, `--sw-margin`.
- Focus: visible 2px signal outline.

## Constraints and risks
- Local Node is v24 while Angular CLI 15.1 supports 14/16/18. The baseline `ng build` works on v24. If that changes, use Node 18.
- Bundle budget: initial 500kb warn / 1mb error (`angular.json`). The Three.js hero loads as a lazy chunk after first paint. One `BufferGeometry` plus a simple material, no models or textures.
- Run GSAP, Lenis and Three loops with `NgZone.runOutsideAngular`.
- Honour `prefers-reduced-motion` (skip Lenis and 3D animation, show a static fallback). Provide a no-WebGL fallback.
- GitHub Pages: keep `<base href>` correct; assets use relative paths.
- Keep the `appResponsive` / `pc` class contract from `CLAUDE.md`.
- `docs/` is not rebuilt during development. Only `ng build` or `ng deploy` updates the live site.

## Implementation order (one component per step, reviewed before the next)
0. Baseline, dependencies, tokens. Done.
1. Foundation: `ScrollService` (Lenis + GSAP ticker sync, outside zone) and a `reveal` directive for text and section reveals.
2. `NavMenuComponent`: fixed bar with sliding-highlight hover and active-section tracking.
3. `BannerComponent`: hero with the lazy-loaded 3D object (the one bold moment) and typographic name and title.
4. `PersonalInfoComponent`.
5. `SkillsComponent`: grouped grid, no progress bars.
6. `ProjectsComponent`: editorial list with hover preview.
7. `WorkExpComponent` and `EducationComponent`: timeline (this content is a real sequence).
8. `ContactComponent` and footer.
9. Polish: reduced motion, focus styles, Lighthouse, budget check, remove `boxicons` and the Google Fonts import, deploy.

## Code conventions
- Every function gets a docstring of 2-3 lines: what it does, which part of the code produces the result, and an example. Complex functions (Lenis/GSAP sync, 3D render loop, reveal directive) get extra inline comments and a worked example. Trivial ones get a short docstring only.
- Small diffs per step, no giant commits.

## Verification
- `ng build` (production) passes with no budget errors. Check initial bundle size and the lazy hero chunk size.
- `ng serve`: check desktop and mobile widths (the `pc` class), keyboard focus, reduced motion on, WebGL disabled.
- `ng test` passes (update specs for changed components).
- `npx http-server docs` to smoke-test the built output the way GitHub Pages serves it.
