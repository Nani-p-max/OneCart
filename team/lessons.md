# Team Lessons

Durable, one-line constraints distilled by `@scribe` at the close of runs.
Injected automatically at session start (newest 15 under `## Active Lessons`).

Format: `- [YYYY-MM-DD] [HARNESS|LOOP|GRAPH|CODE] <actionable constraint>`

## Active Lessons
- [2026-12-24] [HARNESS] On Windows with Node v24 behind a local TLS root CA, pass `NODE_OPTIONS="--use-system-ca"` for `npm install` and bake `--use-system-ca` into `package.json` Next.js scripts (`dev`/`build`/`start`) to avoid `UNABLE_TO_VERIFY_LEAF_SIGNATURE`.
- [2026-12-24] [CODE] Wrap `useSearchParams()` in `<Suspense>` inside `src/app/share/page.tsx` so Next.js 15 static prerendering passes during `npm run build`.
- [2026-12-24] [CODE] Hallmark `sloplint.mjs` requires `/* Hallmark ...` with a capital `H` on line 1 of `src/app/globals.css`.
- [2026-12-24] [CODE] E-commerce product pages (Amazon, Myntra, Flipkart) often exceed 1 MB or gate desktop UAs; use a 3 MB fetch cap with WhatsApp UA fallback merge, store-specific extractors (Amazon DOM, Myntra `window.__myx` template expansion, Flipkart nested-array JSON-LD), CDN `http://` -> `https://` upgrade, and an SSRF-safe `/api/image` proxy fallback for hotlink-protected thumbnails.
- [2026-12-24] [CODE] Reject bare store-name interstitial `<title>` values (`Amazon.in`, `Flipkart.com: Online Shopping...`) in `isBotWallTitle()`, prefer Amazon `.a-price-whole` + non-zero `.a-price-fraction` over decimal-less `.a-offscreen` (avoids 100x inflation), and strip `[` `]` around IPv6 URL hostnames before `net.isIP()` in `assertSafePublicUrl`.
- [2026-12-24] [CODE] Use Safari macOS UA as `DEFAULT_UA` in `src/lib/ssrf.ts` to pass Akamai/Amazon WAFs, scope redirect cookies as host-only by default (validating `Domain=` against multi-label public suffixes), and check `FORBIDDEN_SCHEME_REGEX` before regex-extracting `http(s)://` URLs in `extractUrlFromSharePayload`.
- [2026-12-24] [CODE] Add `suppressHydrationWarning` on `<html>`, `<body>`, and SSR form controls (`search`, `QuickAddBar`, `sort`) so browser extensions (e.g., QuillBot `data-qb-installed`) do not trigger Next.js 15 hydration errors.
