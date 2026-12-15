# Nº 01 · Pasang — A Living Almanac of the Sea

> **Scroll downward to dive — `0 m → −10,935 m`.** An interactive vertical descent from the sunlit surface to Challenger Deep, powered by real-time local sky light, astronomical lunar phases, M2 tidal estimates, Beer–Lambert wavelength attenuation, Verlet deep-sea physics, and a single-context WebGL ocean.
>
> Volume one of the **Living Almanacs · Planet Cross-Section** trilogy (**`Nº 01 Pasang`** · `Nº 02 Langit` · `Nº 03 Bara`).

![Nº 01 · Pasang — 01 Sekarang Real-Time Sea Surface, Solar/Lunar Light, Tide Dial & Parallax Hero](./public/preview-hero.jpg)

---

## Table of Contents

- [Overview](#overview)
- [Visual Showcase](#visual-showcase)
- [Nine Oceanic Zones & Four Scientific Plates](#nine-oceanic-zones--four-scientific-plates)
- [Role & Craft Scope](#role--craft-scope)
- [Tech Stack](#tech-stack)
- [Architecture & Directory Structure](#architecture--directory-structure)
- [Performance & Engineering Rules](#performance--engineering-rules)
- [Running Locally](#running-locally)
- [QA URL Parameters](#qa-url-parameters)
- [Scientific Sources](#scientific-sources)
- [License](#license)

---

## Overview

**Pasang** pairs oceanography with restrained maritime editorial craft. Scrolling downward ergonomically dives the visitor across nine continuous zones — opening on a living sea surface computed for the visitor's local hour, lunar phase, and tidal stage, before stepping through lunar gravitational bulges, a procedural breaking surf shore with wet-sand footprints and an interactive tide pool, Beer–Lambert color absorption in the sunlight zone, a 24-hour WWII "false bottom" sonar echogram, cursor-lantern bioluminescence in pitch darkness, and a measured hydrographic abyss plunging past Mount Everest inverted down to Challenger Deep (`10,935 m`).

---

## Visual Showcase

### Subsurface Plates — Sunlight, Midnight & Abyssal Hydrography

| `05 · Zona Cahaya` — Fig. 1 Wavelength Absorption (`0–200 m`) | `07 · Zona Tengah Malam` — Fig. 3 Cursor-Lantern Bioluminescence (`1,000–4,000 m`) |
|---|---|
| ![05 Zona Cahaya — Sunlight Zone](./public/preview-sunlight.jpg) | ![07 Zona Tengah Malam — Midnight Zone](./public/preview-midnight.jpg) |

### `08 · Abisal` — Fig. 4 Measured Hydrographic Plate (`4,000–10,935 m`)

![08 Abisal — Hydrographic Pressure Plate](./public/preview-abyss.jpg)

---

## Nine Oceanic Zones & Four Scientific Plates

### `01 · Sekarang` / Now (`0 m`)
- **Real-Time Local Sky & WebGL Ocean (OGL):** A 24-stop interpolated sky palette, animated sunlit/moonlit water surface, celestial astrolabe, atmospheric canvas, and multi-plane hero parallax rig driven by the visitor's local clock.
- **Astronomical Moon & M2 Lunar Tide:** Real-time lunar phase, illumination, and principal M2 tidal height estimate (spring tide at new/full moon, neap at quarters).
- **Interactive Time Dial & Presets:** Drag the celestial dial (`← →` by minute, `Shift` by hour, `Home` to return to now) or switch presets to watch dawn, midday, dusk, and starlit night glide across the sea; fling throwable GSAP inertia stickers.

### `02 · Tarikan` / The Pull (`0 m`)
- Interactive **lunar orbit instrument**: drag the moon around Earth to compare spring tides and neap tides directly and visualize why coastal seas experience two high tides each day.

### `03 · Pantai` / Shore (`0 m`)
- **Aerial Procedural Surf:** Continuous depth-graded shoreline (deep teal → turquoise → clear water over sand with shallow caustics), breaking waves, foaming swash, and receding water leaving darkening wet sand that dries back out.
- **Live Tidal Shoreline & 24h Time-Lapse:** The waterline shifts with the active tide height; trigger **"Watch a day of tides"** to play `24h 50m` of tidal oscillation in ~28 seconds.
- **Footprints, Tide Pool & Foam Cup Signing:** Walk footprints onto dry sand and watch incoming surf erase them where water reaches; toss and inspect six intertidal creatures inside the tide pool; sign a **styrofoam cup** that accompanies you down to `10,935 m`, shrinking under hydrostatic pressure before returning as a souvenir.

### `04 · Selam` / The Dive (`5 m`)
- Submersion threshold (*"Hold your breath — Selam, and under."*), crossing `5 m · 1.5 atm` with layered subsurface dive atmosphere transitioning from sunlit air into open water.

### `05 · Zona Cahaya` / Sunlight (`0–200 m`) — *Fig. 1*
- **Where the Colours Go:** Drag or scroll a red reef fish down across five light shafts as Beer–Lambert wavelength attenuation strips red first, then orange and yellow, leaving green and deep blue — turning the red fish black by `~100 m`. Tap the fish to switch on a submersible white lamp and reveal its true pigment.
- **World-Space Fish School & Depth Landmarks:** Swimming schools advance along world coordinates beside true-depth markers — recreational scuba (`40 m`), deep scuba record (`332 m`), Cuvier's beaked whale (`2,992 m`), and RMS *Titanic* (`3,784 m`).

### `06 · Zona Senja` / Twilight (`200–1,000 m`) — *Fig. 2*
- **The False Bottom:** Interactive 24-hour sonar echogram illustrating **Diel Vertical Migration** (*Deep Scattering Layer*), rising at dusk and sinking at dawn to match the visitor's hour — the biological sound-scattering layer that fooled WWII sonar operators (`300–500 m` by day). Hover or scrub along the echogram to inspect live depth readings.

### `07 · Zona Tengah Malam` / Midnight (`1,000–4,000 m`) — *Fig. 3*
- **Your Cursor Is the Only Light:** In total aphotic darkness, the pointer becomes a submersible lantern revealing five Verlet-simulated deep-sea organisms with live specimen callouts (`3a–3e`), field log notes, and glowing disturbed plankton trails:
  - *Atolla wyvillei* — pulsing crimson crown jelly; disturb it to trigger its bioluminescent burglar alarm.
  - **Gulper eel** — hinged pouch jaw with undulating ribbon tail.
  - *Malacosteus niger* — dragonfish sweeping a private far-red beam.
  - **Anglerfish** — bouncing luminous esca lure.
  - **Siphonophore** — drifting colonial chain that recoils on approach.

### `08 · Abisal` / Abyss (`4,000–10,935 m`) — *Fig. 4*
- **The Weight of Water:** Scientific hydrographic measurement plate spanning `4,000–10,935 m` with **Mount Everest (`8,849 m`) inverted** directly beside the depth axis and a scroll-extended dimension ribbon counting the remaining `2,086 m` of ocean beneath its submerged summit.
- **Hydrostatic Pressure Instrument:** Live `atm` primary readout paired with `kg/cm²` (`atm × 1.0332`) whose variable-font weight thickens across 32 discrete steps with depth, alongside annotations for the Hadal Zone (`6,000 m`), deepest recorded fish (`8,336 m`), *Trieste* 1960 (`10,916 m`), and Challenger Deep (`10,935 m`) seafloor life (*xenophyophores* & *Hirondellea gigas*).

### `09 · Kembali` / Return (`10,935 m → 0 m`)
- Surface recovery with your compressed **styrofoam cup souvenir** (`CupSouvenir`), smooth return-to-surface controls, and editorial colophon.

### Global Maritime Chrome & Audio
- **Sounding-Line Scrollbar (`Sounding`):** Replaces the native scrollbar with a right-edge nautical lead line whose lead weight swings on scroll inertia, can be dragged directly, and carries traditional fathom marks (leather, calico, red bunting, serge) announcing each zone crossing (*"By the mark · 200 m"*).
- **Surface-Tension Droplet Cursor (`Cursor`):** Fine-pointer droplet ring that stretches along motion velocity, snaps into a circular action lens over controls, and ripples on click.
- **Depth Gauge (`DepthGauge`), Header (`Header`) & Ambient Audio (`audio.ts`):** Live depth/atmosphere readout and optional synthetic oceanic audio.

---

## Role & Craft Scope

- **Role:** Creative Technologist, Front-End & WebGL Graphics Engineer, Art Direction & Motion Design
- **Scope:** End-to-end concept, oceanographic modeling (lunar ephemeris, M2 tides, Beer–Lambert spectral attenuation, hydrostatic pressure, diel migration), custom OGL/GLSL ocean surface shaders, procedural surf & Verlet deep-sea creature simulation, GSAP + Lenis single-ticker choreography, custom nautical chrome (sounding line & surface-tension cursor), synthetic Web Audio, accessibility (`prefers-reduced-motion`, keyboard navigation), and Next.js 16 performance engineering.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16.4.3](https://nextjs.org/) (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) |
| UI & Language | [React 19](https://react.dev/) + TypeScript 5 |
| Motion & Scroll | [GSAP 3.15](https://gsap.com/) (`ScrollTrigger`, `Draggable`, `InertiaPlugin`) + [Lenis 1.3](https://lenis.darkroom.engineering/) |
| WebGL Graphics | [OGL 1.0](https://github.com/oframe/ogl) — single WebGL context, custom GLSL ocean shaders |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) + variable typography (`Fraunces`, `Hanken Grotesk`, `Geist Mono`) |
| Audio | Native Web Audio API (synthetic ocean & deep-water ambience) |
| Linting | ESLint 9 (`eslint-config-next`) |

---

## Architecture & Directory Structure

```text
Pasang/
├── public/
│   ├── preview-*.jpg            Showcase captures (hero, sunlight, midnight, abyss)
│   └── assets/
│       ├── hero/                Sky & sea-fog photographic plates (noon, dusk, night, sea-fog)
│       ├── creatures/           Eight deep-sea & reef creature plates
│       └── stickers/            Throwable buoy, foam-cup & mountain plates
└── src/
    ├── app/
    │   ├── layout.tsx           Fonts (Fraunces, Hanken Grotesk, Geist Mono), metadata, zero-FOUC bootScript
    │   ├── page.tsx             9-zone vertical composition with per-zone <Suspense> boundaries
    │   ├── globals.css          Design tokens, zone palettes, droplet cursor & sounding-line styles
    │   └── icon.svg
    ├── components/
    │   ├── gl/                  Ocean.tsx · OceanLayer.tsx · shaders.ts (single OGL WebGL context)
    │   ├── canvas/              FishSchool.tsx · MarineSnow.tsx · Plankton.tsx (world-space sticky canvases)
    │   ├── chrome/              Header · Cursor · Sounding · DepthGauge · Preloader
    │   ├── cup/                 CupCompanion · CupSign · CupSouvenir
    │   ├── stickers/            Sticker · LiveStickers · shapes
    │   ├── providers/           Experience · MotionManager · StickerManager
    │   ├── ui/                  ErodeText · Magnetic · TimeDial · WaveDivider · text
    │   └── sections/
    │       ├── Now.tsx          now/CelestialAstrolabe · HeroAtmosphereCanvas · HeroParallaxRig · HeroReadout · HeroTimePresets · HeroTitle · ScrollCue
    │       ├── Pull.tsx         pull/Orbit
    │       ├── Shore.tsx        shore/Surf · Footprints · TideBands · TidePool
    │       ├── Dive.tsx         dive/DiveAtmosphere
    │       ├── Landmarks.tsx    True-depth ocean landmarks
    │       ├── Sunlight.tsx     sunlight/ColourDepth
    │       ├── Twilight.tsx     twilight/Echogram · Migration
    │       ├── Midnight.tsx     midnight/Deep · Creatures · Lantern · Alarm · FieldLog · creatures/{angler,atolla,gulper,loosejaw,siphonophore,kit}
    │       ├── Abyss.tsx        abyss/Plate · Measure · Pressure · Seafloor
    │       └── Return.tsx       return/ReturnActions
    ├── content/
    │   └── copy.ts              All editorial copy, Indonesian zone titles & NOAA/Scripps citations
    └── lib/
        ├── ticker.ts            Single requestAnimationFrame hub via gsap.ticker
        ├── depth.ts             Continuous 0 m → 10,935 m depth signal from scroll position
        ├── moon.ts              Astronomical lunar phase & sky position calculations
        ├── tide.ts              Principal M2 lunar tidal height estimator
        ├── tide-lapse.ts        24h 50m compressed tidal cycle playback
        ├── sky.ts               24-stop local hour sky/water palette interpolation
        ├── sky-store.ts         Reactive sky & clock store
        ├── ocean-state.ts       Mutable bridge for WebGL ocean uniforms
        ├── colour-depth.ts      Beer–Lambert per-wavelength water absorption solver
        ├── surf.ts              Procedural shoreline wave & wet-sand helpers
        ├── cup.ts               Styrofoam cup hydrostatic compression physics & state
        ├── deep.ts              Midnight zone lantern & creature helpers
        ├── audio.ts             Procedural Web Audio ambient engine
        ├── env.ts               Device performance tiering & reduced-motion detection
        ├── scroll.ts            Lenis smooth scroll bridge (autoRaf: false)
        ├── pointer.ts           Unified pointer coordinates
        ├── rect.ts              Cached bounding-rect geometry (zero per-frame layout reads)
        ├── hydrated.ts          SSR hydration guard
        ├── intro.ts             Preloader readiness state
        └── math.ts              lerp, smoothstep, mixRgb, hexToRgb, clamp
```

---

## Performance & Engineering Rules

- **Single `requestAnimationFrame` (`1 rAF`):** Every per-frame loop runs through [`src/lib/ticker.ts`](src/lib/ticker.ts) (`gsap.ticker`) and pauses automatically whenever a zone leaves the viewport.
- **Zero React Re-Renders per Frame:** Element bounds come from cached geometry ([`src/lib/rect.ts`](src/lib/rect.ts)), and the droplet cursor & sounding line write `transform` only while actively moving (zero DOM writes at rest).
- **Single WebGL Context (`1 GL`):** [`Ocean.tsx`](src/components/gl/Ocean.tsx) compiles asynchronously via `KHR_parallel_shader_compile`, lowers render scale automatically if frame times exceed ~21 ms, and halts draws whenever opaque zones or the preloader cover the viewport.
- **Viewport-Height Sticky Canvases & Idle Painting:** `FishSchool`, `MarineSnow`, and `Plankton` run on single-screen sticky canvases inside `.clip-box` (`overflow: clip`); the `Echogram` paints once to `ImageData` in ≤ 6 ms idle slices; `Surf` redraws only the visible band + half-viewport overscan; `Midnight` steps Verlet physics exclusively when creatures are near the screen.
- **Selective Hydration & Static Markup:** Each zone hydrates inside its own `<Suspense>` boundary; draggable stickers initialize lazily on first press; `Abyss/Plate.tsx` renders static server markup with zero initial JS and `Pressure.tsx` mutates DOM text only on value changes across 32 discrete font-weight steps.
- **Zero-FOUC Chrome & CSS Pause:** `html[data-js]` hides the native scrollbar before first paint (zero horizontal shift), and CSS animations pause automatically outside `.zone[data-inview]`.

---

## Running Locally

**Requirements:** Node.js `20+` and npm.

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev
```

### Production Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

---

## QA URL Parameters

Append query parameters to test deterministic lighting, device tiers, or reduced motion:

| Parameter | Example | Behaviour |
|---|---|---|
| `?t=` | `?t=2026-10-30T21:40` | Locks local clock, sky light, lunar phase, and tidal stage to a specific timestamp. |
| `?q=` | `?q=low` / `mid` / `high` | Forces device performance tier and WebGL/canvas budget. |
| `?motion=` | `?motion=reduce` | Simulates `prefers-reduced-motion`: calm transitions and reduced animation loops while keeping interactive instruments functional. |

---

## Scientific Sources

All quantitative figures are grounded in primary oceanographic references documented in [`src/content/copy.ts`](src/content/copy.ts):

- **NOAA Ocean Service & NOAA Ocean Exploration:** light-zone boundaries (`200 m` / `1,000 m`), hydrostatic pressure (`+1 atm` per `10.06 m`), Challenger Deep depth (`±10,935 m`), Diel Vertical Migration as *"the greatest migration on Earth"*, spectral light absorption with depth (red lost first; red fish appears black by `100 m`; irradiance drops `10×` per `75 m`), and the WWII sonar *"false bottom"* (`300–500 m` by day).
- **Scripps Institution of Oceanography:** *xenophyophores* documented at `10,641 m` (2011) and *Hirondellea gigas* amphipods collected at `10,929 m` in Challenger Deep.
- **Hydrographic Calculations & Coordinates:** `kg/cm² = atm × 1.0332`; `2,086 m = 10,935 − 8,849 m` (Mount Everest height); Challenger Deep coordinates `11°22.4′N 142°35.5′E`.

> Note: Tidal height displayed in `01 · Sekarang` and `03 · Pantai` is an astronomical **M2 lunar estimate** for illustration, not a coastal navigation prediction.

---

## License

MIT
