# Phase 1: Core PWA (`01-PLAN`)

## Scope
Build the complete Phase 1 OneCart PWA in `c:\MY PROJECTS\OneCart`:
1. Next.js 15 + TypeScript + Tailwind v4 + Framer Motion + Dexie project setup.
2. Core domain logic (`src/lib/types.ts`, `src/lib/url.ts`, `src/lib/stores.ts`, `src/lib/ssrf.ts`, `src/lib/metadata.ts`, `src/lib/db.ts`, `src/lib/sample-items.ts`).
3. Secure `/api/resolve` endpoint (`src/app/api/resolve/route.ts`).
4. PWA manifest (`public/manifest.webmanifest`), service worker (`public/sw.js`), icons (`public/icons/*`), and Coral SVG textures (`public/textures/*`).
5. Coral 3D interactive motion UI (`src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/share/page.tsx`, and `src/components/*`).
6. Unit tests (`src/lib/__tests__/resolve.test.ts`), proof commands (`typecheck`, `lint`, `test`, `build`), and runtime smoke verification.

<threat_model>
## Security Threat Model (ASVS L1)

### 1. Server-Side Request Forgery (SSRF) in `POST /api/resolve`
- **Risk**: Attacker supplies `http://127.0.0.1:8080`, `http://169.254.169.254/latest/meta-data/`, `http://localhost`, or a hostname resolving to a private IP, or redirects to one.
- **Mitigation**: `assertSafePublicUrl` enforces `http:`/`https:` only, rejects `localhost`/`*.local`/`*.internal`, resolves DNS via `dns.promises.lookup(..., { all: true })`, and rejects any private/loopback/link-local/CGNAT/reserved IPv4 or IPv6 address. `safeFetchWithRedirects` uses `redirect: "manual"` and re-validates every `Location` hop (max 5 redirects). SSRF failures return HTTP `400` without falling back.

### 2. Cross-Site Scripting (XSS) via Scraped Metadata & Shared URLs
- **Risk**: Malicious page or share payload provides `javascript:alert(1)` or `data:text/html,...` as product URL or `og:image`.
- **Mitigation**: `canonicalizeUrl` and `validateHttpUrl` enforce `http:` or `https:` protocol strictly. UI components validate `isSafeHttpUrl(url)` before rendering `<a href>` or `<img>` tags. React JSX auto-escapes all scraped text (`title`, `brand`, `storeName`).

### 3. Denial of Service (DoS) via Slowloris, Large Bodies, or Redirect Loops
- **Risk**: Target server hangs, streams gigabytes, or loops redirects indefinitely.
- **Mitigation**: `AbortController` timeout (`6000ms`), max `5` redirects, and streaming body reader capped at `512 * 1024` bytes.
</threat_model>

## Verification Plan
- `npm run typecheck` -> exit 0
- `npm run lint` -> exit 0
- `npm test` -> exit 0 (all unit tests pass)
- `npm run build` -> exit 0
- Runtime HTTP smoke tests on `/`, `/manifest.webmanifest`, `/share`, and `/api/resolve` SSRF rejection.
