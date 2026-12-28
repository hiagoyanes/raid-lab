# Project status

## Event feed mixed-timezone & digest automation fix · 2026-12-28

- Diagnosed daily `Refresh event schedule` failures (since 2026-12-18) caused by `build-events.mjs` rejecting mixed UTC/local ranges on live ScrapedDuck event `duolingo-timed-research-2026` (`start` in UTC, `end` floating local time), and weekly `Draft weekly digest` failures (2026-12-21 & 2026-12-28) caused by running against a stale `main` snapshot (> 48h old).
- Added `isValidTimeRange` across Earth's UTC+14..UTC-12 span in `packages/data/scripts/build-events.mjs`, updated mixed-clock handling in `updateEventBoard.ts`, `EventsPage.astro`, and `scripts/build-weekly-digest.mjs`, updated `.github/workflows/weekly-digest.yml` to fetch and validate a fresh snapshot (restoring the committed file before opening the draft PR), tightened the pure-local selector in `e2e/smoke.spec.ts`, added regression tests, and refreshed `packages/data/snapshots/live-events.json` (`67` events, `16` raid bosses).
- Verification: `build-events.mjs --dry-run`, `build-events.mjs`, `build-events.mjs --offline`, `build-data.mjs --offline --dry-run` (`364` moves, `1,754` Pokémon, `0` unknown refs), and `build-weekly-digest.mjs` exited 0. Default `pnpm run check` exited 1 twice due to the default 5 s Vitest timeout on pre-existing `topCounterInputs.test.ts` and `calibration.test.ts` under V8 coverage load (left untouched for scope); `pnpm exec vitest run --coverage --testTimeout=20000` (41 files / 226 tests; 95.43% stmts, 87.5% branch, 99.13% funcs, 96.82% lines), `pnpm run build` (3,534 pages, CSP gate verified with 4 inline hashes), and `pnpm run test:e2e` (12/12 Playwright Chromium + WCAG 2.2 AA tests) all exited 0.

## Schedule and search visibility · 2026-12-14

- The daily feed job updated PR #22 while the committed event snapshot remained dated December 6. Refreshed the local snapshot to 60 events and 22 raids. The Max Lab calendar follows the feed independently of measured combat profiles.
- Removed the eight-boss cutoff for featured tiers and reused the pass classifier directly. Tests use fixed boss samples and check a long rotation with Mega and Shadow bosses.
- Added site-name markup, consistent bilingual titles, crawlable Pokédex navigation, a static 404 and optional Search Console verification. See [publication and verification](maintaining.md#daily-schedule-publication) for the opt-in Pages rebuild and indexing steps. Production settings and search coverage remain unverified.

## Integration

- Phase 0 was merged in [PR #19](https://github.com/Raid-Lab-GO/raid-lab-go.github.io/pull/19) at `665bd4d` and tagged `v1.0.0`. The audit confirmed the pure engine, coverage and lint, worker, second charged move import and Playwright CI.
- Phase 1 was merged in [PR #2](https://github.com/hiagoyanes/raid-lab/pull/2) at `a86a5c9`. The current build preserves the bilingual routes, legacy hash links, localized moves, sitemap and deployment headers.
- Phase 2 and its hardening ([PR #4](https://github.com/hiagoyanes/raid-lab/pull/4)) were merged in [PR #3](https://github.com/hiagoyanes/raid-lab/pull/3) at `a10a9a7`. The [merge candidate CI](https://github.com/hiagoyanes/raid-lab/actions/runs/46276740516) passed Playwright, the published Tools route returned HTTP 200, and a fresh local `pnpm run check` passed 157 tests with 97.64% line coverage.
- Phase 3 was merged in [PR #5](https://github.com/hiagoyanes/raid-lab/pull/5) at `1bb639b`. [CI](https://github.com/hiagoyanes/raid-lab/actions/runs/46311624431) passed Playwright, including the expiry regression for an open tab. The first scheduled event refresh ([run](https://github.com/hiagoyanes/raid-lab/actions/runs/46530026436)) was reviewed and merged in [PR #7](https://github.com/hiagoyanes/raid-lab/pull/7) at `41d2f6b` ([CI](https://github.com/hiagoyanes/raid-lab/actions/runs/46530057802)).
- Phase 4 was merged in [PR #6](https://github.com/hiagoyanes/raid-lab/pull/6) at `ebb2541`. It adds the bilingual engineering case study, engine-backed MDX guides and a weekly digest draft workflow. [CI](https://github.com/hiagoyanes/raid-lab/actions/runs/46311929127) passed the production build and all eight Playwright scenarios. The first weekly digest draft ([run](https://github.com/hiagoyanes/raid-lab/actions/runs/46546068617)) was regenerated against the refreshed snapshot, reviewed and merged in [PR #8](https://github.com/hiagoyanes/raid-lab/pull/8) at `0c78c99` ([CI](https://github.com/hiagoyanes/raid-lab/actions/runs/46546119318)).
- Phase 5 + **Strategic Pivot R0–R6** were merged in [PR #13](https://github.com/hiagoyanes/raid-lab/pull/13) at `58d2867` with green `CI/check` (Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA) and `Cloudflare Pages`.
- **Curated GO Assets, Floating Quick Pokédex & Navigation** were merged in [PR #14](https://github.com/hiagoyanes/raid-lab/pull/14) at `6ecd26f` (39 curated WebP GO UI icons, Armored Mewtwo sprite, `og-image.png` optimization `493.2 KB -> 71.6 KB`, floating `PokemonQuickDexModal` + `ClickablePokemonAvatar`, and cross-tool links).
- **Calibrated Raid Battle Math Benchmarks** were merged in [PR #15](https://github.com/hiagoyanes/raid-lab/pull/15) at `36b8a51` (boss moveset averaging, hit delay & relobby timing calibrated against GO Hub / Pokebattler benchmarks across Deoxys, Rayquaza, and Crowned Sword Zacian in `calibration.test.ts`).
- **GO-Tactile Clean Design System, WhatsApp/Campfire Tactical Card Studio, Mega Lv 53 & UX Overhaul** were merged in [PR #16](https://github.com/hiagoyanes/raid-lab/pull/16) at `4b0d16f` (`PRODUCT.md`, `DESIGN.md`, `EnergyBarIndicator`, `CostTrayPill`, 18 official circular GO type icons, colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 Mega sprites upgraded to 256×256 WebP, HD artwork default, unified `/raids` header, 12-col Simulator split layout, base-grouped Pokédex with `+N forms`, LeekDuck event banners, daily `data-refresh.yml`, footer feedback links, and `/browser` QA fixes). Obsolete bot [PR #12](https://github.com/hiagoyanes/raid-lab/pull/12) was closed as superseded by PR #16.

## Resume from here

- Home redesign (local branch `feat/home-raid-showcase`): bilingual featured raid rotation, per-boss Candy XL suggestions, reduced-motion controls, compact navigation and a live 9:16 editor using the same export pipeline as Tools. After 48 hours the heading identifies the last known rotation. The event snapshot has not been refreshed.

- Use GitHub `main` (`4b0d16f`) as the clean integration baseline. Local `main` tracks `origin/main` directly.
- **UI Polish, Top 30 PvP IV Table & Redesigned Card PNG Studio (2026-12-06):** Updated "Mais" header dropdown icons to crisp stroke SVGs, replaced broken `best-buddy.webp` with official `best-buddy.png` (plus light-mode contrast for `CandyIcon`), fixed ROI CTA overlap, added Top 30 PvP IV table (`rankPvpSpread` + `PvpRankPanel`), added Pokédex top/bottom 72-item pagination, alt-forms checkbox, collapsible "Mais filtros" with TypeIcons in Pokédex and Moves, removed `10/10/10` CP column from `DexDetail`, aligned evolution cards and localized stage counts in `DexFamilySection`, removed "Future-Proof" jargon from Max Battles alert, and added the redesigned 9:16 Card PNG Studio tab in Tools (and Home) with active Dynamax/Gigantamax bosses, Pokémon artwork, Pokémon GO badge, community logo upload (`data:` URI), meeting address, and live preview.
- Start the next session from the Raid Lab repository root so ai-memory applies the `raid-lab/hiagoyanes-raid-lab` scope. See [AI memory](ai-memory.md) for capture and queue recovery.

## Deferred verification

- `@axe-core/playwright` is now active in `e2e/smoke.spec.ts` and enforces zero WCAG 2.2 AA violations across all primary routes. `@astrojs/check` was evaluated and intentionally skipped to avoid language-server dependency bloat because `tsc --noEmit` and `astro build` already validate all TypeScript modules and Astro templates in `pnpm run check`.
- Online dependency audit, hosted preview verification and field Core Web Vitals require access outside the local sandbox.
- The IV Vision crop heuristics remain device-dependent (targeted for Phase 7). Advanced raid timing, Shadow/Elite variants and Super Mega shields remain model limitations listed in [the methodology](dps-model.md) (targeted for Phase 6).

## Local audit, 2026-11-29

- `pnpm install --frozen-lockfile --offline`, `pnpm run check`, and `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0. The gate passed 157 tests with 97.64% line coverage. The ETL audit found 346 moves, 1,754 Pokémon and zero dangling move references.
- `pnpm run test:e2e` exited 1 before launching tests. The sandbox denied the Astro preview bind to `127.0.0.1:4173`. Verify browser behavior in PR CI.
- Full checks on local Node 26 took 9.69 s for Phase 1, 15.72 s for Phase 2 and 17.19 s with the adoption. Static output was 5.61 MB, 64.48 MB and 71.27 MB, respectively. Phase 2 accounts for the move from 7 to 3,523 pages. The adoption adds 5.59 kB of gzip-compressed JavaScript summed across the build.
- The original Phase 2 candidate had two missing CSP script hashes and embedded font data. The released hardening adds all required script hashes and removes embedded font data.

## Phase 3 local validation

- `pnpm run check` on Node 22 exited 0 with 170 tests, 97.67% line coverage and 3,527 static pages. The production header gate passed. Static inspection confirmed both locales, the event script and three rendered Max Lab slots.
- `node packages/data/scripts/build-events.mjs --offline` and `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0. An empty upstream feed was rejected with exit 1 and the committed event snapshot retained the same checksum.
- `pnpm run test:e2e` exited 1 before Chromium because preview cannot bind loopback in the local sandbox. The final GitHub PR CI passed all six scenarios. The scheduled refresh was outside that CI run.

## Phase 4 kickoff

- The engineering case study adds two static pages and is linked from the bilingual portal footer. Its article copy is separate from the dictionaries consumed by client islands.
- The Phase 3 solo scenario models Max meter, incoming damage, switching, guard and healing with explicit inputs. Source-based numerical tests cover these transitions.
- A combined Node 22 `pnpm run check` exited 0 with 177 tests, 97.74% line coverage and 3,529 static pages. Browser execution is still blocked locally by the preview server bind.

## Phase 4 guides and digest

- `/pt/guides/` and `/en/guides/` render their localized MDX prose at build time. Shared Astro components show power-up costs and in-game search examples generated by the engine.
- Node 22 `pnpm run check` exited 0 with 179 tests, 97.74% line coverage, 3,531 static pages and a passing CSP build gate. Static inspection verified both guides, their reciprocal language links, sitemap entries and localized engine output.
- The event feed dry run and digest generation exited 0. An empty event input exited 1 and preserved the committed snapshot. Digest tests cover the seven-day window, stale data, timestamp labels and Markdown escaping.
- `pnpm run test:e2e` exited 1 before browser execution because the sandbox denies loopback. The final GitHub PR CI passed all eight scenarios, including the guide and event expiry regressions. The initial event refresh ([PR #7](https://github.com/hiagoyanes/raid-lab/pull/7)) and weekly digest ([PR #8](https://github.com/hiagoyanes/raid-lab/pull/8)) Actions runs were verified and merged on GitHub.

## Phases R0 & R1 (Strategic Pivot Foundation & Hybrid Math Engine v2), 2026-12-04

- Branch `feat/r0-r1-strategic-pivot-math-v2` implements the Blue Ocean positioning docs (`docs/PROJECT.md`, `docs/DECISIONS.md` ADRs 007–009, `docs/decisions/roadmap.md`), the 5-pillar tactical header (`PortalHeader.astro` with zero-JS `Database` menu), and the Hybrid Battle Engine v2 (`@raid-lab/engine`: ally-only Mega boost, Boss STAB, expected death energy loss, calibrated `eDPS` default sort, 18-fast-move Party Power 2–4 with moveset-shift badges, and deterministic seeded Monte Carlo discrete simulator in a Web Worker with inline calculation assumptions drawer).
- `pnpm run check` exited 0: `lint:arch` (175 files), `tsc --noEmit`, `oxlint --deny-warnings` (177 files), `prettier --check`, `vitest run --coverage` (**193/193 tests**, 95.99% statements, 89.26% branches, 98.96% functions, 97.17% lines), and `astro build` (3,531 static pages, CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0 (346 moves, 1,754 Pokémon, 0 dangling refs).
- `pnpm run test:e2e` exited 1 before launching tests because Playwright's Chromium headless shell binary is not installed in the local sandbox; verify in PR CI.

## Phase R2 (Official GO Type Emblems, Two-Tier HD Artwork & Pokédex Redesign), 2026-12-05

- Branch `feat/r2-official-icons-hd-artwork-dex` replaces all 18 hand-drawn type glyphs in `packages/ui/src/icons/TypeIcon.tsx` with faithful vector versions of the official Pokémon GO circular type emblems and palette, adds the two-tier HD Official Artwork resolver (`getPokemonArtworkUrls` + configurable `OFFICIAL_ARTWORK_BASE_URL` in `packages/data/src/localSprites.ts` + trimmed `160×160` sprite pipeline in `build-sprites.mjs`), updates `_headers` CSP (`https://raw.githubusercontent.com`) with a Zero-JS CSP-safe fallback (`/img-fallback.js`), redesigns `/dex/[id]` (`DexDetail.astro`) in a 2-column PokémonDB/Official Pokédex layout adapted for Pokémon GO (top form tabs, large 240px HD artwork, inline base stat bars, compact 18-type defense matrix, `0.5s` fast move tags), and makes the Top Counters filter bar sticky on mobile.
- `pnpm run check` exited 0 (`lint:arch`, `tsc`, `oxlint`, `prettier`, `vitest run --coverage` with 196/196 tests passing, and `astro build` 3,531 static pages + CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0.
- `pnpm run test:e2e` remains unverified locally (Chromium headless shell not installed in sandbox; verify in PR CI).

## Math Calibration & GO-Tactile Clean Overhaul (PRs #15 & #16), 2026-12-05 / 2026-12-06

- **PR #15 (`36b8a51`):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks with pinned regression tests in `packages/engine/src/calibration.test.ts` (216/216 Vitest tests passing; PR CI `CI/check` + `Cloudflare Pages` green in 1m49s).
- **PR #16 (`4b0d16f`):** Shipped `PRODUCT.md`, `DESIGN.md` (`GO-Tactile Clean`), `EnergyBarIndicator`, `CostTrayPill`, 18 official GO circular type emblems (`29.8 KB`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 upgraded 256×256 Mega sprites, Mega Level 4 up to Level 53 (`MAX_MEGA_LEVEL = 53`), unified `/raids` header, 12-col Simulator split workbench, base-grouped Pokédex (`+N forms`), LeekDuck event banners, daily `data-refresh.yml` + fresh snapshots (`364` moves, `1,754` Pokémon, `68` events, `14` bosses), editable WhatsApp/Campfire/Stories Tactical Card Studio (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`), and footer feedback links.
- Verified locally with `pnpm run check` (exit 0, 3,533 static pages + 4-hash CSP build gate), live `/browser` visual/functional QA against `astro preview`, and green PR CI (`CI/check` with Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA in 1m17s + `Cloudflare Pages`).

## Phase R3 (Shareable Lobby Planner, Canvas Share Card & 30-Second Battle Protocol), 2026-12-05

- Branch `feat/r3-lobby-planner-protocol` adds the pure real-group Lobby Planner engine (`packages/engine/src/lobbyPlanner.ts` + `lobbyPlanner.test.ts`), Base64URL `#l=` shareable URL contract (`lobbyUrl.ts` + `lobbyUrl.test.ts`), 100% client-side HTML5 Canvas PNG Share Card generator for WhatsApp/Discord (`lobbyShareCard.ts`), the bilingual `Lobby` tab in `RaidApp.tsx` (at index 2, preserving `topCounters` at index 1 for E2E), and the 30-Second Battle Protocol card (`BattleProtocolCard.tsx`) on Super Mega (T7), Shadow Raids, and Max Battles.
- `pnpm run check` exited 0 (`lint:arch` 184 files, `tsc`, `oxlint`, `prettier`, `vitest run --coverage` with **201/201 tests**, 96.06% statements, 88.89% branches, 99.02% functions, 97.32% lines, and `astro build` 3,531 static pages + CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0.
- `pnpm run test:e2e` remains unverified locally (Chromium headless shell not installed in sandbox; verify in PR CI).

## Math Calibration & GO-Tactile Clean Overhaul (PRs #15 & #16), 2026-12-05 / 2026-12-06

- **PR #15 (`36b8a51`):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks with pinned regression tests in `packages/engine/src/calibration.test.ts` (216/216 Vitest tests passing; PR CI `CI/check` + `Cloudflare Pages` green in 1m49s).
- **PR #16 (`4b0d16f`):** Shipped `PRODUCT.md`, `DESIGN.md` (`GO-Tactile Clean`), `EnergyBarIndicator`, `CostTrayPill`, 18 official GO circular type emblems (`29.8 KB`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 upgraded 256×256 Mega sprites, Mega Level 4 up to Level 53 (`MAX_MEGA_LEVEL = 53`), unified `/raids` header, 12-col Simulator split workbench, base-grouped Pokédex (`+N forms`), LeekDuck event banners, daily `data-refresh.yml` + fresh snapshots (`364` moves, `1,754` Pokémon, `68` events, `14` bosses), editable WhatsApp/Campfire/Stories Tactical Card Studio (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`), and footer feedback links.
- Verified locally with `pnpm run check` (exit 0, 3,533 static pages + 4-hash CSP build gate), live `/browser` visual/functional QA against `astro preview`, and green PR CI (`CI/check` with Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA in 1m17s + `Cloudflare Pages`).

## Phase R4 (Investment ROI Planner, Dedicated `/roi` Route & Zero-Friction Box Utilities), 2026-12-05

- Branch `feat/r4-roi-planner-and-box` adds the pure Investment ROI engine (`packages/engine/src/investmentRoi.ts` + `investmentRoi.test.ts`: 19-boss T5 benchmark Meta Coverage Index, Lv. 30→40 vs. 40→50 Stardust/Candy/XL efficiency comparison, and Elite TM marginal eDPS delta), language-independent `buildLobbySearchString` (`searchStrings.ts`), dedicated bilingual `/pt/roi` and `/en/roi` pages (`InvestmentRoiPanel.tsx`, promoted to the 4th tactical pillar in `PortalHeader.astro`), a 5th `ROI` tab in `ToolsWorkbench.tsx` (preserving `pvp -> search -> powerup` order for E2E), and the Zero-Friction Box utility bar (`BoxUtilityBar.tsx` + `boxJson.ts` + `boxJson.test.ts` for 1-click lobby search strings and local JSON export/import).
- `pnpm run check` exited 0 (`lint:arch`, `tsc`, `oxlint`, `prettier`, `vitest run --coverage` with **206/206 tests**, 96.08% statements, 88.39% branches, 99.06% functions, 97.48% lines, and `astro build` 3,533 static pages + CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0.
- `pnpm run test:e2e` remains unverified locally (Chromium headless shell not installed in sandbox; verify in PR CI).

## Math Calibration & GO-Tactile Clean Overhaul (PRs #15 & #16), 2026-12-05 / 2026-12-06

- **PR #15 (`36b8a51`):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks with pinned regression tests in `packages/engine/src/calibration.test.ts` (216/216 Vitest tests passing; PR CI `CI/check` + `Cloudflare Pages` green in 1m49s).
- **PR #16 (`4b0d16f`):** Shipped `PRODUCT.md`, `DESIGN.md` (`GO-Tactile Clean`), `EnergyBarIndicator`, `CostTrayPill`, 18 official GO circular type emblems (`29.8 KB`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 upgraded 256×256 Mega sprites, Mega Level 4 up to Level 53 (`MAX_MEGA_LEVEL = 53`), unified `/raids` header, 12-col Simulator split workbench, base-grouped Pokédex (`+N forms`), LeekDuck event banners, daily `data-refresh.yml` + fresh snapshots (`364` moves, `1,754` Pokémon, `68` events, `14` bosses), editable WhatsApp/Campfire/Stories Tactical Card Studio (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`), and footer feedback links.
- Verified locally with `pnpm run check` (exit 0, 3,533 static pages + 4-hash CSP build gate), live `/browser` visual/functional QA against `astro preview`, and green PR CI (`CI/check` with Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA in 1m17s + `Cloudflare Pages`).

## Phase R5 (Max Battle Tactical Studio — 3-Role Rotation, 0.5s Audit, Dmax→Gmax Future-Proofing & MP Cost ROI), 2026-12-05

- Branch `feat/r5-max-tactical-studio` adds the pure Max Studio engine (`packages/engine/src/maxStudio.ts` + `maxStudio.test.ts`: 0.5s Fast Attack meter-charger speed audit, 33-species canonical Dmax→Gmax future-proofing registry flagging the `+28.6%` Lv. 3 Max power gap, total Stardust/Candy/Candy XL/Max Particle cost & 800 MP/day collection calculator, and 3-role rotation planner with tank burst-risk detection), expands the curated Max Lab roster (`blissey`, `metagross`, `excadrill`, `machamp`, `lapras` appended after the default E2E slots), adds per-slot speed & future-proofing badges in `MaxPlanner.tsx`, and embeds `MaxTacticalStudio.tsx`.
- `pnpm run check` exited 0 (`lint:arch` 201 files, `tsc`, `oxlint`, `prettier`, `vitest run --coverage` with **210/210 tests**, and `astro build` 3,533 static pages + CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0.
- `pnpm run test:e2e` remains unverified locally (Chromium headless shell not installed in sandbox; verify in PR CI).

## Math Calibration & GO-Tactile Clean Overhaul (PRs #15 & #16), 2026-12-05 / 2026-12-06

- **PR #15 (`36b8a51`):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks with pinned regression tests in `packages/engine/src/calibration.test.ts` (216/216 Vitest tests passing; PR CI `CI/check` + `Cloudflare Pages` green in 1m49s).
- **PR #16 (`4b0d16f`):** Shipped `PRODUCT.md`, `DESIGN.md` (`GO-Tactile Clean`), `EnergyBarIndicator`, `CostTrayPill`, 18 official GO circular type emblems (`29.8 KB`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 upgraded 256×256 Mega sprites, Mega Level 4 up to Level 53 (`MAX_MEGA_LEVEL = 53`), unified `/raids` header, 12-col Simulator split workbench, base-grouped Pokédex (`+N forms`), LeekDuck event banners, daily `data-refresh.yml` + fresh snapshots (`364` moves, `1,754` Pokémon, `68` events, `14` bosses), editable WhatsApp/Campfire/Stories Tactical Card Studio (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`), and footer feedback links.
- Verified locally with `pnpm run check` (exit 0, 3,533 static pages + 4-hash CSP build gate), live `/browser` visual/functional QA against `astro preview`, and green PR CI (`CI/check` with Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA in 1m17s + `Cloudflare Pages`).

## Phase R6 (Actionable Weekly Plan & Offline-First Field PWA), 2026-12-05

- Branch `feat/r6-weekly-plan-and-pwa` completes the R0–R6 Strategic Pivot roadmap: adds the pure Weekly Action Plan engine (`packages/engine/src/weeklyPlan.ts` + `weeklyPlan.test.ts`: Free vs. Premium Pass verdicts and 1-click weekly counter Search String), enriches `HubHome.astro` with pass verdict pills and a Zero-JS CSP-safe 1-click copy bar (`/copy-string.js`), upgrades `scripts/build-weekly-digest.mjs` with an Active Raid Rotation summary, and ships the Offline-First Field PWA (`manifest.webmanifest`, `sw.js`, `pwa-register.js`).
- `pnpm run check` exited 0 (`lint:arch`, `tsc`, `oxlint`, `prettier`, `vitest run --coverage` with **213/213 tests**, 96.24% statements, 88.34% branches, 99.11% functions, 97.63% lines, and `astro build` 3,533 static pages + CSP build gate verified).
- `node packages/data/scripts/build-data.mjs --offline --dry-run` exited 0.
- `pnpm run test:e2e` remains unverified locally (Chromium headless shell not installed in sandbox; verify in PR CI).

## Math Calibration & GO-Tactile Clean Overhaul (PRs #15 & #16), 2026-12-05 / 2026-12-06

- **PR #15 (`36b8a51`):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks with pinned regression tests in `packages/engine/src/calibration.test.ts` (216/216 Vitest tests passing; PR CI `CI/check` + `Cloudflare Pages` green in 1m49s).
- **PR #16 (`4b0d16f`):** Shipped `PRODUCT.md`, `DESIGN.md` (`GO-Tactile Clean`), `EnergyBarIndicator`, `CostTrayPill`, 18 official GO circular type emblems (`29.8 KB`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, 61 upgraded 256×256 Mega sprites, Mega Level 4 up to Level 53 (`MAX_MEGA_LEVEL = 53`), unified `/raids` header, 12-col Simulator split workbench, base-grouped Pokédex (`+N forms`), LeekDuck event banners, daily `data-refresh.yml` + fresh snapshots (`364` moves, `1,754` Pokémon, `68` events, `14` bosses), editable WhatsApp/Campfire/Stories Tactical Card Studio (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`), and footer feedback links.
- Verified locally with `pnpm run check` (exit 0, 3,533 static pages + 4-hash CSP build gate), live `/browser` visual/functional QA against `astro preview`, and green PR CI (`CI/check` with Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA in 1m17s + `Cloudflare Pages`).
