# Phase 1: Core PWA — UI Design Contract (`01-UI-SPEC`)

## Direction (`ui-design-craft` / Hallmark `Coral` + Unslop)
- **Product**: Universal cross-platform shopping cart PWA for people who add items across many e-commerce apps and forget where they saved them.
- **Character**: Tactile, calm, exact, warm.
- **World**: Fine cotton stationery and physical garment/product tags laid on a warm felt desk under single left daylight.
- **Moments**:
  1. **Interactive 3D Stacked Cart Deck (`CartDeck3D`)** on the warm felt desk stage — pointer-reactive 3D tilt and spring-shuffled card stack.
  2. **Pointer-Reactive 3D Cotton Product Cards (`ProductCard3D`)** — elevated depth layers (`translateZ`), subtle daylight sheen, and coral-pressed status stamps.
- **Signature**: Coral letterpress ink stamp for settled states (`Bought`) + recessed groove segmented controls (`--press-groove`).

## Hallmark Floor & Unslop Non-Negotiables
1. Every color and font declared via `:root` CSS tokens in `src/app/globals.css`. No literal hex colors or `font-family` past the token block.
2. `overflow-x: clip` on both `html` and `body`. Never `100vw`.
3. Instant `:focus-visible` outline on every interactive element.
4. `prefers-reduced-motion: reduce` fallback in CSS + `<MotionConfig reducedMotion="user">`.
5. Never `transition: all`; never animate `width`, `height`, `top`, `left`. Only `transform`, `opacity`, `background-color`, `border-color`, `box-shadow`.
6. Sentence case everywhere (no uppercase tracked labels, no eyebrows).
7. No emojis as icons — use `lucide-react` at `16px`/`18px` with `strokeWidth={1.5}`.
8. No purple-to-blue gradients, no neon glows, no card-inside-card, no middle-dot meta strings, no exclamation marks or hype copy, no invented metrics.
9. Tabular figures (`Geist Mono`, `font-variant-numeric: tabular-nums`) for prices and counts.
