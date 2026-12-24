# Active Handoff

goal: Build OneCart PWA Phase 1 (Core PWA, secure /api/resolve, Dexie IndexedDB, and Coral 3D interactive motion UI)
done:
- Initialized Next.js 15 + TypeScript + Tailwind v4 + Framer Motion + Dexie + Vitest project
- Scaffolded Swarm Bootstrap harness (AGENTS.md, HANDOFF.md, team/*) and GSD planning docs (.planning/*)
- Built /api/resolve with SSRF guard (assertSafePublicUrl, isPrivateOrReservedIp), redirect unwrapping, store detection, category inference, and JSON-LD/OG/slug fallbacks
- Added PWA manifest.webmanifest (Web Share Target -> /share), sw.js, PNG/SVG icons, and Coral procedural SVG textures (cotton.svg, felt.svg)
- Built Coral 3D interactive motion UI (CartDeck3D, ProductCard3D, GrooveTabs, QuickAddBar, ItemDetailSheet, /share page)
- Verified Hallmark sloplint (0 FAIL, 1 WARN), runtime HTTP smoke tests (/ -> 200, /manifest.webmanifest -> 200, /share -> 200, /api/resolve SSRF -> 400), and all 4 proof commands
- Fixed auto-loading images & product details on link paste: baked `--use-system-ca` into `package.json` scripts, raised fetch cap to 3 MB with WhatsApp UA fallback and `safeFetchImage` in `src/lib/ssrf.ts`, added Amazon DOM / Myntra `window.__myx` / Flipkart nested-array JSON-LD / CDN https upgrade in `src/lib/metadata.ts`, merged primary + WhatsApp fallback in `/api/resolve`, added SSRF-safe `/api/image` proxy, updated `ProductThumbnail` (direct -> proxy -> fallback + `referrerPolicy`) and `QuickAddBar` (live auto-resolve preview on paste)
- Expanded `src/lib/__tests__/resolve.test.ts` to 21/21 passing unit tests (Amazon DOM, bare store-name interstitial rejection, `.a-price-whole` preference preventing 100x decimal-less `.a-offscreen` inflation, bracketed IPv6 SSRF blocking, Myntra `window.__myx` template expansion + https upgrade, Flipkart nested-array JSON-LD) and verified all 4 proof commands exit `0`
- Fixed `#6` audit defects: Amazon bare store-name interstitial bot-wall rejection, `.a-price-whole` preference over decimal-less `.a-offscreen`, bracketed IPv6 literal stripping in `assertSafePublicUrl`, Hallmark em-dash removal in `QuickAddBar.tsx`, and Hallmark 39a `.input-stock:focus` border removal in `globals.css` (sloplint 0 FAIL)
- Fixed pasted link resolution & Next.js 15 hydration mismatch error (`/swarm` with `@resolver` + `@ui-fixer` + `@verifier` ACCEPT): switched `DEFAULT_UA` to Safari macOS UA, added host-only/public-suffix-safe cookie scoping & `Twitterbot/1.0` fallback in `/api/resolve`, fixed Amazon `#landingImage` `data-a-dynamic-image` priority, Myntra `window.__myx` balanced JSON extraction, JSON-LD `ProductGroup`/`hasVariant`, `__NEXT_DATA__` fallback, schemeless URL support + forbidden-scheme pre-check in `src/lib/url.ts`, added `suppressHydrationWarning` on root/SSR controls, fixed `QuickAddBar` paste/submit race + Retry UI, and added `naturalWidth <= 2` pixel check in `ProductThumbnail` (35/35 unit tests, live Amazon/Flipkart/Myntra/Nykaa + Playwright browser check passing with 0 console errors)
tried:
next: Phase 2 (Intent collections, multi-tag filtering, price range filter, quick triage)
never: push, deploy, touch .env*, delete tests, loosen assertions, or bypass SSRF/Hallmark Floor rules
files_touched:
- package.json, tsconfig.json, next.config.ts, postcss.config.mjs, eslint.config.mjs, vitest.config.ts, .gitignore
- AGENTS.md, HANDOFF.md, team/*, .planning/*
- src/lib/*, src/lib/__tests__/resolve.test.ts, src/app/api/resolve/route.ts, src/app/api/image/route.ts
- public/manifest.webmanifest, public/sw.js, public/icons/*, public/textures/*
- src/app/globals.css, src/app/layout.tsx, src/app/page.tsx, src/app/share/page.tsx, src/components/*
