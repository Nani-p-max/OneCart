# OneCart — 6-Act 3D Cinema Motion Script & Bernice Keepsake Box Storyboard

**Creative Direction:** Organimo-inspired continuous 3D WebGL atelier cinema (`/`) paired with Bernice-inspired tactile hinged keepsake boxes (Act 4 & `/cart`).  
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
   - Zero hardcoded hex colors outside `:root` in `src/app/globals.css`. Use semantic cinema and box tokens (`--color-cinema-void`, `--color-cinema-dusk`, `--color-cinema-card`, `--color-cinema-ink`, `--color-cinema-muted`, `--color-cinema-line`, `--color-cinema-glass`, `--color-box-kraft`, `--color-box-lid`, `--color-box-ribbon`, `--color-box-shadow`, `--color-coral-btn`, `--color-cotton`, `--color-desk`).
   - Zero `transition: all` or animating layout properties (`width`, `height`, `top`, `left`). Animate only `transform` and `opacity` (plus WebGL uniforms/transforms).
   - Zero purple-blue gradients; warmth comes from obsidian dusk, terracotta coral, travertine, and sunlit cotton.
3. **Accessibility & Reduced Motion:**
   - Honor `prefers-reduced-motion: reduce` (`useReducedMotion()` in Framer Motion and reduced-motion static camera anchors in WebGL).
   - Every interactive Bernice box supports keyboard focus (`Enter` / `Space` / hover) and never traps pointer scroll.
   - At `1280×800`, Act 1 hero headline, primary CTA (`Open your cart`), and scroll cue (`Scroll to step inside`) fit cleanly above the fold without clipping.

---

## 2. Continuous 6-Act Scroll Architecture & Camera Spline

The landing page (`/`) runs as a `600vh` scroll container over a `fixed inset-0` WebGL canvas (`CinemaCanvas3D`), with a floating editorial typography layer (`CinemaOverlay`) and a slim right-edge 6-pip progress indicator + muted-by-default ambient Web Audio chord toggle (`ScrollTrack`).

### 2.1 Camera Spline Coordinates (`CatmullRomCurve3` / Keyframe Interpolation)

World units are right-handed (`+X` right, `+Y` up, `+Z` toward viewer). Camera `fov` interpolates smoothly between `38°` (monumental close-ups) and `46°` (spatial atelier vistas).

| Act | Scroll Range | Camera Position `(x, y, z)` | LookAt Target `(x, y, z)` | FOV | Motion Feel & Damping |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Act 1** | `0.00 – 0.18` | `(0.0, 1.85, 7.40)` → `(1.10, 1.60, 5.60)` | `(0.0, 0.85, 0.0)` | `42°` | Slow, grounded approach toward the sunlit travertine pedestal; gentle pointer parallax (`±0.18x`, `±0.10y`). |
| **Act 2** | `0.18 – 0.36` | `(1.10, 1.60, 5.60)` → `(-2.40, 1.15, 3.80)` | `(-0.35, 0.70, -2.50)` | `44°` | Low-angle lateral glide skimming just above the mirror-still travertine reflection plane. |
| **Act 3** | `0.36 – 0.54` | `(-2.40, 1.15, 3.80)` → `(2.60, 2.35, 0.40)` | `(0.20, 1.25, -5.80)` | `46°` | Rising arc following floating carved travertine stepping stones toward brass and coral architectural arcs. |
| **Act 4** | `0.54 – 0.72` | `(2.60, 2.35, 0.40)` → `(0.00, 3.40, -3.20)` | `(0.00, 0.40, -8.50)` | `42°` | Overhead-tilted atelier reveal opening into the sunlit warm cotton floor where the 4 interactive Bernice boxes sit in DOM foreground. |
| **Act 5** | `0.72 – 0.88` | `(0.00, 3.40, -3.20)` → `(0.00, 1.75, -10.40)` | `(0.00, 1.40, -14.20)` | `44°` | Centered orbital pull-in around the suspended golden-hour collector's box; user drag adds `±360°` yaw + clamped `±18°` pitch. |
| **Act 6** | `0.88 – 1.00` | `(0.00, 1.75, -10.40)` → `(0.00, 1.35, -15.80)` | `(0.00, 1.15, -18.50)` | `38°` | Monumental symmetrical close-up locking onto the ribbon-tied OneCart Collector's Box above the floating charcoal footer card. |

**Interpolation & Damping:**
- Scroll progress `p ∈ [0, 1]` is smoothed with exponential damping (`damp(current, target, 4.5, delta)`).
- Reduced motion (`prefers-reduced-motion: reduce`): `damp` snaps immediately to act anchor (`(0, 1.6, 6.2)` in Act 1, etc.) with zero continuous hover bobbing or pointer parallax.

---

## 3. Lighting Transitions & Atmosphere Curve

Lighting shifts continuously across the 6 acts without hard cuts, moving from warm obsidian dusk through twilight mist and sunlit cotton atelier to golden hour and monumental twilight close-up.

| Act | Scroll | Background / Fog Color | Key Light (Direction, Color, Intensity) | Rim / Fill Light | Ambient / Hemisphere |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Act 1: Obsidian Dusk** | `0.00 – 0.18` | Deep warm obsidian (`--color-cinema-void` / `#181412` equiv. linear) | Sunlit warm-white spot `(4, 7, 5)`, `3400K`, `2.6` | Soft coral-amber box crack glow `(0, 0.9, 0)` point light `1.8`, cool dusk rim `(-4, 3, -3)` `0.9` | Hemisphere sky `#3a2d28` / ground `#120e0d`, `0.55` |
| **Act 2: Twilight Reflection** | `0.18 – 0.36` | Alabaster-terracotta mist (`#4a332d` → `#8f6b5e` horizon) | Low grazing warm amber `(5, 2.5, 2)`, `2900K`, `2.2` | Terracotta bounce from reflection plane, `1.1` | Hemisphere `#b58c7a` / `#2c1f1c`, `0.75` |
| **Act 3: Travertine Ascent** | `0.36 – 0.54` | Warm dusk-to-sandstone haze (`#6d564c`) | Architectural raking key `(-4, 6, -2)`, `4000K`, `2.5` | Brushed brass specular rim `(3, 2, -6)`, `1.3` | Hemisphere `#d6c2b4` / `#382c26`, `0.85` |
| **Act 4: Cotton Atelier** | `0.54 – 0.72` | Sunlit warm cotton (`--color-cotton` / `#fbf9f5` mist) | Soft overhead daylight `(2, 9, -5)`, `4800K`, `3.0` | Gentle warm fill `(-3, 4, -8)`, `1.2` | Hemisphere `#fffdf8` / `#e8dfd4`, `1.15` |
| **Act 5: Golden Hour** | `0.72 – 0.88` | Rich golden-amber dusk (`#462c22`) | Low golden-hour sun `(6, 3.2, -12)`, `2600K`, `3.2` | Warm interior box uplight `(0, 1.1, -14.2)`, `2.0` | Hemisphere `#f0b98d` / `#261813`, `0.80` |
| **Act 6: Monumental Box** | `0.88 – 1.00` | Quiet obsidian charcoal (`--color-cinema-void`) | Sculptural top-front softbox `(0, 5.5, -14)`, `3600K`, `2.8` | Crisp coral-edge rim `(-3, 2.5, -19)`, `1.4` | Hemisphere `#503e37` / `#14100e`, `0.60` |

*(Note: WebGL Three.js color uniforms convert the CSS `--color-*` oklch design intent to linear-sRGB at material initialization so the 3D canvas and DOM overlays share one unified palette.)*

---

## 4. PBR Material Specifications

All 3D geometry uses `MeshStandardMaterial` or `MeshPhysicalMaterial` with calibrated roughness and metalness—never flat plastic or default Phong shading.

| Surface / Object | Material Type | Base Color / Albedo | Roughness | Metalness | Special Properties |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Travertine Pedestal & Stepping Stones** | `MeshStandardMaterial` | Warm bone-limestone (`oklch(91% 0.015 68)`) | `0.78` | `0.02` | Subtle procedural micro-pitting bump/normal variation; matte stone edge chamfer. |
| **Mirror-Still Reflection Plane (Act 2)** | `MeshPhysicalMaterial` | Darkened travertine (`oklch(32% 0.018 45)`) | `0.08` | `0.15` | `clearcoat: 0.92`, `clearcoatRoughness: 0.06`, `reflectivity: 0.9` for crisp sneaker & flacon reflections. |
| **Collector's Box Shell (Acts 1, 5, 6)** | `MeshStandardMaterial` | Warm cotton-kraft (`--color-box-kraft`) | `0.86` | `0.00` | Crisp folded-edge bevels; lid inner lip catches warm amber emissive bounce. |
| **Collector's Ribbon & Bow (Act 6)** | `MeshPhysicalMaterial` | Terracotta coral (`--color-box-ribbon`) | `0.42` | `0.05` | `sheen: 0.65`, `sheenRoughness: 0.4` for woven grosgrain satin response. |
| **Sculpted Sneaker (Act 2 & Crown)** | `MeshStandardMaterial` | Alabaster suede + terracotta coral heel tab | `0.72` (suede) / `0.38` (sole) | `0.02` | Multi-part silhouette: sculpted midsole, upper vamp, collar, coral heel accent. |
| **Fragrance Flacon (Act 2 & Crown)** | `MeshPhysicalMaterial` | Warm amber glass + brushed brass cap | `0.06` | `0.00` | `transmission: 0.85`, `ior: 1.52`, `thickness: 0.6`, `attenuationColor` warm amber. |
| **Architect Desk Lamp (Act 3 & Crown)** | `MeshStandardMaterial` | Matte anodized charcoal + brass joint | `0.35` (metal) / `0.85` (brass) | `0.82` | Warm emissive shade interior (`emissiveIntensity: 1.4`). |
| **Mechanical Watch (Act 3 & Crown)** | `MeshPhysicalMaterial` | Brushed steel case + obsidian dial + coral second hand | `0.24` (steel) / `0.04` (crystal) | `0.90` | `clearcoat: 1.0` sapphire crystal dome over recessed dial indices. |
| **Brushed Brass / Coral Arcs (Act 3)** | `MeshStandardMaterial` | Brushed brass (`oklch(76% 0.11 78)`) & coral lacquer | `0.28` | `0.88` | Sweeping thin-gauge architectural arcs framing the stepping-stone path. |

---

## 5. Act-by-Act Storyboard & Salesman Copy

### Act 1 (`0% – 18%`): The Quiet Arrival
- **Visual Stage:** Warm obsidian dusk void (`--color-cinema-void`). A single sunlit travertine pedestal rises from the floor. Resting atop it is the OneCart Collector's Box with its lid slightly cracked open, spilling a soft warm amber-coral glow onto the stone.
- **Camera:** Slow push-in from `(0, 1.85, 7.4)` toward `(1.1, 1.6, 5.6)`.
- **Overlay Choreography (`CinemaOverlay`):**
  - **Bottom-left:**
    - Headline (`display-head`, `--color-cinema-ink`): `"Good taste deserves better than forty open tabs."`
    - Primary CTA: `<LinkButton href="/cart" variant="cinema" size="lg" pill rightIcon="arrow-up-right">Open your cart</LinkButton>`
  - **Bottom-right:**
    - Quiet scroll cue: `"Scroll to step inside"` + `<Icon name="arrow-down" />`
- **Viewport Fit:** Headline, CTA, and scroll cue sit cleanly within `1280×800` at `scrollY = 0`.

### Act 2 (`18% – 36%`): The Memory Plane
- **Visual Stage:** Twilight alabaster-terracotta mist rolls over a mirror-still travertine reflection plane. A sculpted sneaker and a glass fragrance flacon hover gently above their own crisp reflections.
- **Camera:** Low lateral glide skimming the reflection plane, banking left to frame both objects against the mist horizon.
- **Overlay Choreography:**
  - **Left-center editorial lockup:**
    - Primary line: `"You spot it once. You remember it all week."`
    - Secondary line: `"Never let a great find slip back into the noise."`

### Act 3 (`36% – 54%`): The Decision Path
- **Visual Stage:** Carved travertine stepping stones float in ascending rhythm, converging toward slender brushed-brass and terracotta-coral architectural arcs. An architect desk lamp and a mechanical watch hover beside the arcs.
- **Camera:** Sweeping upward arc (`y: 1.15 → 2.35`) tracking the stone cadence into the brass-framed horizon.
- **Overlay Choreography:**
  - **Right-center editorial lockup:**
    - Primary line: `"Every store wants your attention."`
    - Secondary line: `"You only need one place to decide."`

### Act 4 (`54% – 72%`): The Cotton Atelier & 4 Bernice Keepsake Boxes
- **Visual Stage:** The WebGL scene brightens into a sunlit warm cotton atelier floor (`--color-cotton`). The DOM layer (`#act-boxes`, `LandingBoxGallery`) presents 4 interactive Bernice-inspired hinged keepsake boxes in a clean 2×2 / 4-column editorial grid.
- **Overlay Choreography:**
  - **Section Lead:** `"Everything you want, boxed like it matters."`
  - **The 4 Keepsake Boxes (each with 1 pure salesman line + hinged lid reveal):**
    1. `"The shirt you almost forgot."`
    2. `"The lamp that finishes the room."`
    3. `"The pair you will wear every day."`
    4. `"The carryall built for years."`

### Act 5 (`72% – 88%`): The Golden-Hour Crown
- **Visual Stage:** Golden-hour dusk wraps an open Collector's Box suspended mid-air. All 6 sculpted 3D objects (sneaker, fragrance flacon, architect lamp, mechanical watch, tailored shirt silhouette, leather carryall) orbit slowly in a luminous crown above the open lid.
- **Interaction:** Pointer drag rotates the crown `360°` smoothly (`drag-to-spin`), with inertia decay on release.
- **Overlay Choreography:**
  - **Top-left / Left-center:**
    - Primary line: `"Sleep on it. Compare it. Buy it when you are ready."`
    - Secondary line: `"Your taste, on your timeline."`
  - **Subtle Pill Cue:** `<Pill variant="cinema">Drag to inspect</Pill>`

### Act 6 (`88% – 100%`): The Monumental Keepsake & Footer
- **Visual Stage:** Monumental symmetrical close-up of the ribbon-tied OneCart Collector's Box against deep obsidian charcoal.
- **Overlay Choreography:**
  - **Centered above footer:**
    - Headline: `"Stop hunting for what you already found."`
    - Primary CTA: `<LinkButton href="/cart" variant="cinema" size="lg" pill rightIcon="arrow-up-right">Open your cart</LinkButton>`
  - **Floating Charcoal Footer Card (`CinemaFooter`):**
    - `bg-[var(--color-cinema-card)] border border-[var(--color-cinema-line)] rounded-3xl max-w-[1120px] mx-auto px-8 py-8`
    - Top: `<Wordmark size="lg" />` + `"Every store. One quiet place."`
    - Links row: `Your Cart` (`/cart`), `Quick Share` (`/share`), `How to share` (opens share help dialog).
    - Bottom quiet line: `"Stored locally in your browser."`

---

## 6. Bernice-Inspired Hinged Keepsake Box Physics (Act 4 & `/cart`)

Both `LandingBoxGallery` (Act 4 on `/`) and `BerniceCartBox` (every saved item on `/cart`, delegated from `ProductCard3D`) share the same tactile Bernice keepsake box physics:

### 6.1 Structural Layers & CSS 3D Context
- **Outer Perspective Stage:** `perspective: 1100px` on the box wrapper so `rotateX` lid motion reads with true architectural depth.
- **Box Shell (`.bernice-box-shell`):** Warm cotton-kraft folded carton (`--color-box-kraft`), `--tex-cotton` fiber grain, subtle inner lip shadow, and grounded `--color-box-shadow`.
- **Hinged Lid:**
  - Surface: `--color-box-lid` with subtle top highlight and terracotta-coral ribbon accent (`--color-box-ribbon`).
  - **Pivot:** `transformOrigin: "50% 0%"` (hinged along the back-top edge of the box).
  - **Closed State:** `rotateX(0deg)`, resting flush over the inner recess.
  - **Open State (Hover / Focus-Within / Click-Toggle):** `rotateX(-68deg)` (or `-72deg` for deep reveal), lifting smoothly upward and backward so the interior compartment and item preview emerge cleanly.

### 6.2 Motion Curve & Timing
- **Spring / Quintic Physics:**
  - Framer Motion spring: `{ type: "spring", stiffness: 260, damping: 24, mass: 0.9 }` for crisp tactile lid lift without rubbery bounce.
  - CSS fallback / micro-transitions: `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease-out-quint`) at `280ms` (`--dur-medium`).
  - **Inner Keepsake Rise:** As the lid passes `-25deg`, the interior item card/silhouette translates `translateY(-6px)` and scales `1.02` with `opacity: 1`.
- **Reduced Motion (`prefers-reduced-motion: reduce`):**
  - Disable `rotateX` 3D swing; instead reveal the interior card via instant opacity crossfade (`duration: 0`) while keeping clear focus/active border feedback.

### 6.3 Shared `/cart` Integration (`BerniceCartBox` via `ProductCard3D`)
- Every saved item in `/cart` renders inside a Bernice hinged keepsake box, preserving the exact `ProductCard3D({ item, index, onInspect })` signature.
- Hovering or focusing a cart box hinges the lid open to reveal store badge, price, and quick inspect action; clicking opens `ItemDetailSheet` (`onInspect(item)`).
