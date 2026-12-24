# Project State

- **Milestone**: Phase 1 — Core PWA (`01-core-pwa`)
- **Status**: Complete (all proof commands, unit tests, and runtime smoke checks passed)
- **Locked Decisions**:
  - Link-first PWA architecture (no browser extension)
  - Local-first IndexedDB storage via Dexie (`OneCartDB`)
  - UI Direction: Hallmark `Coral` theme + Unslop craft + Framer Motion 3D tactile cards
  - Security: Strict SSRF guard on `/api/resolve` and `http:`/`https:` scheme enforcement on all rendered links
