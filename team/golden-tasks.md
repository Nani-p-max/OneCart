# Golden Tasks

> Read-only to workers and `@scribe`. Managed by project owner / coordinator only.

## Phase 1 Acceptance Benchmarks
1. Share or paste a product link from any store -> `/api/resolve` unwraps redirects, strips tracking params, detects store, and saves to IndexedDB even if remote HTML is blocked.
2. Private/loopback/metadata URLs (`127.0.0.1`, `169.254.169.254`, `::1`, `localhost`) are rejected with HTTP 400 by `/api/resolve`.
3. Main dashboard renders Coral 3D interactive stacked Cart Deck and 3D tiltable Product Cards with instant search, store filter, and status groove tabs.
