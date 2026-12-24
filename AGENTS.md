# OneCart

Link-first universal cross-platform shopping cart PWA. Captures shared or pasted product links from any e-commerce app or browser into a local-first searchable cart with a tactile Coral 3D UI.

## Proof commands

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## Done means

- All 4 proof commands (`typecheck`, `lint`, `test`, `build`) exit `0`.
- `/api/resolve` SSRF guard and metadata parser unit tests pass.
- `manifest.webmanifest` and `/share` Web Share Target route are verified.
- Hallmark Floor & Unslop UI checks are clean (tokens only, no `transition: all`, no hardcoded hex outside `:root`, no emojis as icons, `prefers-reduced-motion` honored).

## Ownership

| Area | Path | Responsibility |
| :--- | :--- | :--- |
| Domain & Storage | `src/lib/` | Link resolution, SSRF guard, store detection, Dexie IndexedDB schema & tests |
| API Routes | `src/app/api/` | Serverless endpoints (`/api/resolve`) |
| UI & Pages | `src/components/`, `src/app/` | Coral design system, 3D interactive motion UI, `/share` intake, PWA shell |
| Static & PWA Assets | `public/` | `manifest.webmanifest`, `sw.js`, textures (`cotton.svg`, `felt.svg`), PWA icons |
| Planning & Memory | `.planning/`, `team/` | GSD phase plans and swarm memory |

## Never

- Never push, deploy, touch `.env*`, delete tests, or loosen assertions without explicit user sign-off.
- Never bypass SSRF checks (`assertSafePublicUrl`, `isPrivateOrReservedIp`) in `/api/resolve`.
- Never render unvalidated URLs (`javascript:`, `data:`) in `<a href>` or `window.open`.
- Never violate Hallmark Floor rules: no `transition: all`, no animating layout properties (`width`, `height`, `top`, `left`), no hardcoded hex colors outside `:root`, no emojis as icons, no purple-blue gradients.

## Swarm & Memory

- Active handoff: `HANDOFF.md`
- Durable lessons: `team/lessons.md`
- Scoreboard & changelog: `team/scoreboard.md`, `team/changelog.md`
- Golden tasks (read-only to workers and `@scribe`): `team/golden-tasks.md`
- Playbook: `swarm-ops` skill
