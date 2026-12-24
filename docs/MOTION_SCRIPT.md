# OneCart — 60 FPS Real-PBR 3D Cinema Motion Script & Bernice Keepsake Box Storyboard

**Creative Direction:** *Honey Bee*-inspired transparent 60 FPS WebGL product cinema (`/`) using real Khronos PBR `.glb` models, paired with Bernice-inspired tactile hinged keepsake boxes (Chapter 03 & `/cart`) showcasing real studio 3D product photography (`/products/*.jpg`).  
**Design System:** Hallmark · Coral · Atmospheric (`oklch` design tokens in `src/app/globals.css`, cotton-kraft and felt SVG textures, `General Sans` display typography, `Geist Mono` tabular numerals).

---

## 1. Non-Negotiable Copy & Visual Guardrails (Anti-Feature-List Persuasion Rules)

Every word, surface, and transition on `/` and `/cart` must obey these strict editorial and technical rules:

1. **Pure Salesman Persuasion Only:** Copy speaks to desire, memory, and calm decision-making.
   - **FORBIDDEN:** Feature lists, bulleted specs, SaaS checklists, technical jargon (`IndexedDB`, `PWA`, `local-first`, `SSR`, `metadata`, `parser`, `offline sync`), or marketing clichés.
   - **FORBIDDEN PUNCTUATION & CHROME:**
     - Zero middle-dots (`·`) in visible UI copy.
     - Zero exclamation marks (`!`) anywhere in cinema or box copy.
     - Zero uppercase tracked labels (`letter-spacing: 0.1em+` all-caps eyebrows/kickers).
     - Zero emojis used as icons (use Lucide icons via `Icon.tsx` only).
2. **Hallmark Floor & Token Discipline:**
   - Zero hardcoded hex colors outside `:root` in `src/app/globals.css`. Use semantic chapter, cinema, and box tokens (`--color-chapter-dark`, `--color-chapter-paper`, `--color-chapter-espresso`, `--color-chapter-cotton`, `--color-chapter-num`, `--color-chapter-num-dark`, `--color-cinema-void`, `--color-cinema-card`, `--color-cinema-ink`, `--color-cinema-line`, `--color-cinema-glass`, `--color-box-kraft`, `--color-box-lid`, `--color-box-ribbon`, `--color-box-shadow`, `--color-coral-btn`, `--color-cotton`, `--color-desk`).
   - Zero `transition: all` or animating layout properties (`width`, `height`, `top`, `left`). Animate only `transform` and `opacity` (plus WebGL transforms).
   - Zero purple-blue gradients; warmth comes from obsidian, espresso, warm paper, cotton, and terracotta coral.
3. **Accessibility & Reduced Motion:**
   - Honor `prefers-reduced-motion: reduce` (`useReducedMotion()` in `page.tsx` passed to `RealPbrStage` and `LandingBoxGallery` / `BerniceCartBox`).
   - Every interactive Bernice box supports keyboard focus (`Enter` / `Space` / hover) and never traps pointer scroll.

---

## 2. 60 FPS Real-PBR WebGL Architecture (`RealPbrStage`)

Instead of procedural primitives, heavy post-processing, or scroll-driven React state, the stage renders 5 real Khronos PBR `.glb` models in a single transparent WebGL pass over alternating `100svh` HTML chapters.

### 2.1 Renderer, Camera & Frame Budget
- **Canvas:** `fixed inset-0 z-20 pointer-events-none`, `alpha: true`, `antialias: true`, `powerPreference: "high-performance"`.
- **Pixel Ratio:** `Math.min(window.devicePixelRatio || 1, 1.5)` to cap fill-rate on high-DPI displays.
- **Tone Mapping:** `THREE.ACESFilmicToneMapping`, `toneMappingExposure: 1.12`.
- **Camera:** `THREE.PerspectiveCamera(30, aspect, 0.1, 100)` fixed at `(0, 0, 10)`.
- **Zero Shadow Maps & Zero Fog:** `renderer.shadowMap.enabled = false`, no `FogExp2`.
- **Visibility Pause:** `requestAnimationFrame` pauses automatically when `document.hidden === true`.
- **Telemetry Hook:** `window.__ONECART_STAGE_STATS` exposes `{ readyModels, drawCalls, triangles, geometries, textures, shadowMapEnabled: false }` updated on model load and every 30 frames.

### 2.2 Zero-Re-Render Scroll & Reveal Pipeline
- **WebGL Scroll (`flightChoreography.ts`):** Reads `window.scrollY / Math.max(1, window.innerHeight)` directly inside `requestAnimationFrame`—**ZERO `useScroll`, ZERO `useTransform`, ZERO React state updates on scroll**. Smoothness uses exponential damping `1 - Math.exp(-dt * 4.2)`.
- **DOM Reveals (`CinemaSections.tsx`):** Native `IntersectionObserver` (`threshold: 0.25`) adds the `"in"` class once per `<section>` to trigger GPU-composited `.reveal`, `.d1`–`.d3`, and `.line-rise` CSS transitions.
- **Adaptive Header (`CinemaHeader.tsx`):** Lightweight passive scroll listener (`rAF`-throttled) checks `data-theme="light" | "dark"` at `y = innerHeight * 0.06` and only updates React state when the boolean flips.
- **Compositor Cleanliness:** No `backdrop-blur-md` on `cinema-ghost` buttons or `cinema` pills, and no full-screen `.cinema-grain` SVG overlay over WebGL, preventing expensive compositor blur/overdraw passes.

### 2.3 Khronos `.glb` Assets & Material Optimization (`glbLoader.ts` & `pbrOptimizer.ts`)
All 5 models live in `public/models/` and are normalized on load via `THREE.Box3` to unit size `1.0` centered at `(0, 0, 0)`:

| Key (`PbrProductKey`) | Asset Path | Role in Cinema | Variants / Special Notes |
| :--- | :--- | :--- | :--- |
| `"sneaker"` | `/models/sneaker.glb` | **Hero (`p = 0`)** & Finale option | **Priority-loaded first** (`onHeroReady`, `onVariantsLoaded`). Supports `KHR_materials_variants` (`Midnight`, `Beach`, `Street`). |
| `"watch"` | `/models/watch.glb` | **Chapter 01 (`p = 1`)** & Finale option | Streamed in parallel after Hero sneaker resolves. |
| `"sunglasses"` | `/models/sunglasses.glb` | **Chapter 02 (`p = 2`)** & Finale option | Streamed in parallel; transmission converted to fast single-pass physical glass. |
| `"chair"` | `/models/chair.glb` | **Chapter 02 (`p = 2`)** & Finale option | Velvet armchair streamed in parallel. |
| `"lamp"` | `/models/lamp.glb` | **Chapter 03 (`p = 3`)** & Finale option | Floats top-right clear of Bernice boxes. |

**Critical 60 FPS Material Pass (`pbrOptimizer.ts`):**
- Every mesh sets `castShadow = false`, `receiveShadow = false`, `frustumCulled = false`.
- `MeshStandardMaterial` and `MeshPhysicalMaterial` set `envMapIntensity = 1.05`.
- **Single-Pass Glass Rule:** Any `MeshPhysicalMaterial` with `transmission > 0` is converted to `transmission = 0`, `thickness = 0`, `transparent = true`, `opacity = Math.min(mat.opacity || 1, 0.88)`, `clearcoat = 1.0`, `clearcoatRoughness = 0.06`, `needsUpdate = true` (including dynamically swapped `KHR_materials_variants` materials). This eliminates Three.js's expensive second full-scene transmission render pass.

### 2.4 Studio Lighting (`studioLighting.ts`)
- `RoomEnvironment` + `PMREMGenerator` with `scene.environmentIntensity = 0.95`.
- 3 clean studio lights: warm key `DirectionalLight`, cool sky `HemisphereLight`, and coral rim `DirectionalLight`—no shadow maps.

---

## 3. 5-Chapter Viewport Choreography & Salesman Copy

Viewport positioning uses frustum-matched units at `z = 0`:
`halfH = Math.tan((15 * Math.PI) / 180) * 10`, `halfW = halfH * aspect`.

| Chapter | Scroll `p` | Theme Token | 3D Stage Positioning (`x, y` normalized viewport) | Editorial Copy & Interactive Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Hero** | `0.0` | `data-theme="dark"` (`--color-chapter-dark`) | **Sneaker** right-of-center (`0.27, -0.04` desktop; `0.0, 0.22` mobile). Pointer tilt + `360°` drag-to-spin when `p < 0.45`. | Headline: `"Good taste deserves"` / `"one quiet room"`<br>Line: `"You find it once. Never lose it in forty tabs again"`<br>CTA: `Open your cart` (`/cart`) + `sneakerVariants` colorway pills (`Midnight`, `Beach`, `Street`). |
| **Chapter 01** | `1.0` | `data-theme="light"` (`--color-chapter-paper`) | **Chronograph Watch** glides into left-stage (`-0.27, 0.0` desktop; `0.0, 0.24` mobile). | Numeral: `01` (`--color-chapter-num`)<br>Headline: `"You spot it once. You remember it all week"`<br>Line: `"Every store pulls you somewhere else. Keep what caught your eye before it disappears"` |
| **Chapter 02** | `2.0` | `data-theme="dark"` (`--color-chapter-espresso`) | **Velvet Armchair** (`0.26, -0.06`) + **Designer Sunglasses** (`0.16, 0.22`) float on right-stage. | Numeral: `02` (`--color-chapter-num-dark`)<br>Headline: `"Everything you love, never two taps away"`<br>Line: `"Hold every piece until the moment feels right"` |
| **Chapter 03** | `3.0` | `data-theme="light"` (`--color-chapter-cotton`, `#act-boxes`) | **Sculpted Lamp** floats top-right (`0.36, 0.36`, scale `0.55`), completely clear of the 4 Bernice keepsake boxes. | Renders `<LandingBoxGallery />` with 4 real `/products/*.jpg` keepsake boxes + `"Open your full cart"` CTA. |
| **Chapter 04 (Finale)** | `4.0` | `data-theme="dark"` (`--color-chapter-dark`) | Selected `finaleProduct` (`sneaker \| watch \| sunglasses \| chair \| lamp`) on center-upper stage (`0.0, 0.16`) as a `360°` drag-to-spin studio turntable. | 5-product switcher pills (`Sneaker`, `Watch`, `Sunglasses`, `Chair`, `Lamp`) + `"Drag to rotate"` pill.<br>Headline: `"Stop hunting for what you already found"`<br>CTA: `Open your cart` (`/cart`) above `<CinemaFooter />` (`"Every store. One quiet place"`, `"Stored locally in your browser"`). |

---

## 4. Bernice-Inspired Hinged Keepsake Boxes (Chapter 03 & `/cart`)

Both `LandingBoxGallery` (Chapter 03 on `/`) and `BerniceCartBox` (every saved item on `/cart`, delegated from `ProductCard3D`) share tactile Bernice keepsake box physics with **100% real studio 3D product photography** (`/products/*.jpg`):

### 4.1 Real Studio Product Photography (No Cartoon SVGs)
- **Chapter 03 (`LandingBoxGallery.tsx`):**
  1. `Runner Low Suede` — `Myntra`, `₹6,499`, `/products/sneaker.jpg`, `"The pair you will wear every day"`, `var(--color-tint-coral)`
  2. `Steel Chronograph` — `Amazon`, `₹14,990`, `/products/watch.jpg`, `"The piece that finishes the wrist"`, `var(--color-tint-apricot)`
  3. `Acetate Sun Frames` — `Zara`, `₹3,590`, `/products/sunglasses.jpg`, `"The pair you reach for every morning"`, `var(--color-tint-sky)`
  4. `Velvet Accent Chair` — `Flipkart`, `₹18,490`, `/products/chair.jpg`, `"The seat that makes the room"`, `var(--color-tint-sage)`
- **`/cart` (`BerniceCartBox.tsx` & `CartStage3D.tsx`):**
  - `ProductThumbnail.tsx` allows safe local `/products/<slug>.(jpg|png|webp)` paths directly without routing through `/api/image`.
  - `SAMPLE_ITEMS` (`src/lib/sample-items.ts`) map to `/products/sneaker.jpg`, `/products/lamp.jpg`, `/products/watch.jpg`, `/products/sunglasses.jpg`, and `/products/chair.jpg`.

### 4.2 Hinged Lid Physics & Zero-Ghosting Rule
- **3D Context:** Outer `perspective: 1100px`, inner `transformStyle: "preserve-3d"`.
- **Hinged Lid:** `transformOrigin: "50% 0%"` (back-top edge pivot) rotating `rotateX(-36deg)` on hover, `focus-within`, or tap toggle (and open by default on `/cart` so saved items are immediately scannable).
- **Zero Ghosting:** When a lid is open, its surface/label fades cleanly (`opacity: 0`) so lid typography never ghosts over the revealed product photo.
- **Reduced Motion:** `useReducedMotion()` disables 3D `rotateX` swing and uses crisp opacity state changes instead.
