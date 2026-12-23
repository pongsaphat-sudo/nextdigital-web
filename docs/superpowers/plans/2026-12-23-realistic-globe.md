# Realistic Globe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page globe with the approved satellite-imagery prototype, without slowing the page down.

**Architecture:** A framework-free three.js scene (`globe/scene.ts`) is loaded with `import()` after the page is idle and laid over a still poster. CSS alone decides where the planet sits (one "frame" box); the scene measures that box and solves its camera from it, so poster and 3D always coincide. React owns the current view and renders the translated pins; the scene only positions them.

**Tech Stack:** Next.js 16.5.3, React 19, TypeScript, Tailwind v4, next-intl, three 0.185 (no R3F/drei), sharp (build-time only)

**Spec:** `docs/superpowers/specs/2026-12-23-realistic-globe-design.md` · **Look reference:** `prototypes/globe`

## Global Constraints

- FCP ≤ 0.3 s, LCP ≤ 0.5 s (production build, this Mac). 3D code starts only after the page has loaded.
- Globe code ≤ 200 KB gzip. Images + map lines ≤ 1.3 MB desktop, ≤ 0.65 MB phone. Texture memory ≤ 60 / 25 MB.
- Poster ≤ 60 KB per file.
- Dusk light only: no light switch, no stats panel.
- 4K day map only when width ≥ 768, `deviceMemory` ≥ 4 or unknown, max texture ≥ 4096.
- Credit text exactly `Imagery: NASA Earth Observatory`; no NASA logo.
- New copy: `home.map.hq` = สำนักงานใหญ่ / Headquarters / 总部. HQ pin and Chinese name of Khlong Toei stay as they are.
- NASA source images stay out of git. Nothing is pushed.
- No new lint errors beyond the 3 existing ones in `app.js` and `dev-server.cjs`.

## Review Focus

1. Visitor clicks "Thailand" before the 3D is ready → the click is remembered and flown once ready (Task 4).
2. Visitor leaves the page while textures are loading → load is aborted, no leftover canvas or WebGL context (Task 4).
3. Visitor drags the globe more than half way round, then zooms → camera takes the short way (Task 2, `nearestLon`).
4. Phone is rotated across 768 px while zoomed in → layout and camera re-solve, labels stay on their places (Task 4).
5. Stage-4 files never arrive → Thailand and Bangkok still show lights from the 2K map, not a dark or scrambled ground (Task 3).

---

### Task 1: Separate the Next upgrade

**Files:** Commit only `package.json`, `package-lock.json`

- [ ] Create branch `chore/next-16.5.3` from `main`; commit the two files as `chore: upgrade Next.js to 16.5.3`
- [ ] Create branch `feature/realistic-globe` from it; commit `docs/` as `docs: realistic globe spec and plan`

### Task 2: Geometry helpers, places, assets

**Files:**
- Create: `src/components/home/globe/math.ts`, `math.test.mjs`, `places.ts`, `assets/*`
- Create: `scripts/globe/build-textures.mjs` (from the prototype; output → `assets/`, source → `scripts/globe/source/`)
- Modify: `package.json` (`"test": "node --test \"src/**/*.test.mjs\""`; dev deps), `.gitignore` (`/scripts/globe/source/`)

**Interfaces — Produces:**
- `type Vec3 = [number, number, number]`
- `latLonToXyz(lat: number, lon: number, radius?: number): Vec3` — same convention as three's `SphereGeometry` UVs
- `clamp(x, min, max): number`, `easeInOutCubic(t): number`
- `nearestLon(lon: number, reference: number): number` — same meridian, within ±180 of `reference`
- `isFacing(point: Vec3, camera: Vec3): boolean` — clears the horizon with a 3% margin
- `distanceForRadius(radiusPx: number, viewportHeight: number, fovDeg: number): number`
- `coast(velocity: number, dt: number): { moved: number; velocity: number }` — friction 3.5/s, independent of frame rate
- `places.ts`: `type GlobeView = "world" | "thailand" | "bangkok"`, `BANGKOK`, `HQ`, `REGION`, `CITIES`, `VIEWS`, `PINS: Pin[]` with `{ id, label, lat, lon, view, hero?, hq?, goesTo?, side?, dy? }` (`label` is a key under `home.map`)

- [ ] Write the failing tests: Bangkok lands on the known vector and round-trips; lon 90 → `z = -1`; `nearestLon(-201, 101) === 159`; far side of the globe is not facing at distance 3.35, Bangkok districts are facing from 0.031 above; `distanceForRadius` reproduces 3.35 for the prototype's 0.4542·h radius; `coast` over 1 s gives the same distance in 1, 30 and 120 steps
- [ ] Run `npm test` → fails (module missing); implement; run → passes
- [ ] Move assets and script, run all five build tasks, confirm sizes match the prototype
- [ ] Commit `feat: globe geometry helpers and map assets`

### Task 3: The scene

**Files:** Create `src/components/home/globe/shaders.ts`, `src/components/home/globe/scene.ts`

**Interfaces — Produces:**
```ts
export type GlobeOptions = {
  container: HTMLElement;            // canvas parent, fills the hero
  frame: HTMLElement;                // CSS box equal to the planet's outline in the world view
  pinLayer: HTMLElement;             // holds [data-pin="<Pin.id>"] elements
  onViewRequest: (view: GlobeView) => void; // click on the ground
  onLost: () => void;                // WebGL context lost
  signal: AbortSignal;               // aborting disposes everything
};
export type GlobeHandle = { setView: (view: GlobeView) => void };
export function createGlobe(options: GlobeOptions): Promise<GlobeHandle>; // resolves once the first frame can be drawn; rejects if WebGL2 or a stage-3 file is missing
```

- [ ] Port shaders unchanged except: detailed-region dimming and dot matrix scale with `uHasSea`, so the 2K map is used until the detail arrives (Review Focus 5)
- [ ] Port the scene with typed three imports; camera distance and offset come from `frame`; `uHasSea` eases 0→1 over 0.6 s
- [ ] Reduced motion: no sway, no parallax, frozen shader clock, instant view changes, lines and arcs fully drawn
- [ ] Abort: stop the loop, remove listeners and observer, dispose geometries, materials, textures, renderer; release the context; remove the canvas
- [ ] In development only, expose `window.__globe` (renderer, scene, camera, stats) for the poster capture and measurements
- [ ] `npx tsc --noEmit` passes; commit `feat: satellite globe scene`

### Task 4: Home page integration

**Files:**
- Modify: `src/components/home/GlobeMap.tsx`, `src/components/home/HomeExperience.tsx`, `src/app/globals.css`, `messages/{th,en,zh}.json`
- Delete: `src/components/home/EarthGlobe.tsx`

- [ ] `GlobeMap`: modes `"loading" | "live" | "poster"`; waits for window load, then idle, then `import("./globe/scene")`; skips it when `navigator.connection.saveData`; any rejection or `onLost` → `"poster"`, view back to `world`, buttons and hint hidden
- [ ] Frame box in container units: desktop centre 67% / 50%, diameter `min(90.8cqh, 65.5cqw)`; below 768 px centre 50% / 70%, diameter `min(46.7cqh, 101cqw)`
- [ ] Pins rendered by React as `<button>` when `goesTo` is set, otherwise `<span>`; hidden with `visibility` so only visible ones take focus
- [ ] `HomeExperience`: description under the headline at every width, right column removed, text top-aligned below 768 px, minimum height 780 px there
- [ ] Browser checks for Review Focus 1, 2, 4 and all three languages
- [ ] Commit `feat: use the satellite globe on the home page`

### Task 5: Posters

**Files:** Create `assets/poster-desktop.webp`, `assets/poster-phone.webp`; modify `GlobeMap.tsx`

- [ ] Render the world view at time 0 without stars, pulse or pins, transparent, image box = 1.24 × frame, camera distance 3.35 (desktop) and 6.3 (phone); encode ≤ 60 KB each
- [ ] Show with `<picture>`, centred on the frame; fade out when live
- [ ] Overlay check: poster and first 3D frame differ by ≤ 1 px at the outline
- [ ] Commit `feat: still globe poster while 3D loads`

### Task 6: Verify against the spec, then clean up

- [ ] Production build: measure every row of spec section 7; screenshots at 1440×810, 1280×720, 768×1024, 375×812, 360×640
- [ ] Spec section 5: no WebGL2, data saver, failed stage-3 file, failed stage-4 file, context loss, reduced motion
- [ ] Home ↔ About five times: one canvas, no growth, no console errors
- [ ] Remove `@react-three/fiber`, `@react-three/drei`; update `README.md`; delete `prototypes/`, the `globe-prototype` launch entry and the `bkk-pulse` keyframes
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`; commit `chore: remove the old globe and prototype`
