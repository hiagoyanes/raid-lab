# Changelog

All notable changes to Raid Lab are documented in this file.

The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/) for public URL/storage contracts (`#s=` simulation hash, `localStorage` schemas, and canonical route slugs).

## [Unreleased]

- Added dated bilingual weekly and boss pages, OG cards, calendar downloads, portable Box codes and mobile raid settings. Updated Party Power charge estimates and added golden tests, Astro diagnostics, asset validation and optional consent-gated analytics. See [audit](docs/AUDIT_REPORT.md).

### Added
- **GO-Tactile Clean Design System & WhatsApp/Campfire Tactical Card Studio (PR #16):** Adopted `PRODUCT.md` and `DESIGN.md` (`GO-Tactile Clean` WCAG 2.2 AA Light/Dark tokens), added `EnergyBarIndicator` and `CostTrayPill` in `@raid-lab/ui`, converted all 18 official Pokémon GO circular type emblems (`apps/web/public/assets/go/types/*.webp`), colorful Best Buddy ribbon, real T4/T6/T7 raid eggs, and 61 upgraded `256×256` Mega sprites; added **Mega Level 4 up to Level 53** (`MAX_MEGA_LEVEL = 53`); redesigned `/raids` into a unified header + 12-column desktop split workbench; grouped `/dex` by base species (`+N forms` badges); added LeekDuck-style event banners & category pills in `/events`; added the editable **WhatsApp/Campfire/Stories Tactical Card & Search String Studio** (`WeeklyCardStudio.tsx` + `tacticalCardCanvas.ts`, 1080×1920 PNG export); switched `data-refresh.yml` to daily (`09:00 UTC`); and added footer feedback links.
- **Calibrated Raid Battle Math Benchmarks (PR #15):** Calibrated `battleModel.ts` and `rankings.ts` against GO Hub / Pokebattler benchmarks (boss moveset averaging, hit delay, relobby timing) with pinned regression tests in `packages/engine/src/calibration.test.ts`.
- **Curated GO Assets & Floating Quick Pokédex Modal (PR #14):** Added 39 curated Pokémon GO WebP UI icons, Armored Mewtwo sprite, `og-image.png` optimization, and the floating `PokemonQuickDexModal` + `ClickablePokemonAvatar` across tools.
- **Strategic Pivot R0–R6 (PR #13):** Hybrid Battle Engine v2 (calibrated `eDPS`, seeded Monte Carlo Web Worker, 18-fast-move Party Power 2–4), Shareable Lobby Planner (`#l=`) + Canvas share card, 30-Second Battle Protocol cards, Investment ROI Planner (`/roi` & Tools tab), Max Battle Tactical Studio (3-role rotation, 0.5s charger audit, Dmax→Gmax future-proofing, MP ROI), Weekly Action Plan pass verdicts, and Offline-First Field PWA (`manifest.webmanifest`, `sw.js`).
- **Phase 5 — Pokémon Visual Overhaul, Connected Pokédex & Daily Command Center:** Enriched all 1,754 species entries in `pokemon.json` with National Pokédex numbers (`dex`), `familyId`, and `evolutions` (candy costs, trade-free flags, and evolution items) from the Game Master; added connected Evolution Chains, Regional & Alternate Forms, and Mega/Primal transformation cards on `/dex/[id]`; added Generation/Region (`G1 Kanto`–`G9 Paldea`), Form Category, and `#Dex` filters/sorting on `/dex`; added the Tactical Command Center on `/pt/` and `/en/`, resolved raid boss sprites and 1-click Raid Simulator deep links on `/events`, the automated Mega Candy XL Optimizer (`recommendMegaForCandyXl`), Pokédex sensor LED header accents, and Pokémon sprites across Max Lab and PvP Ranker selectors.
- **Automated WCAG 2.2 AA E2E Auditing:** Integrated `@axe-core/playwright` across all primary routes in `e2e/smoke.spec.ts`.
- **Bilingual MDX guides and weekly digest draft:** Static `/pt/guides/` and `/en/guides/` render MDX prose and examples from the Power-Up and Search String engine modules. The weekly workflow proposes a Markdown event digest for editorial review in a draft PR.
- **Static Bilingual Database (`/dex`, `/dex/[id]`, `/moves`, `/types`):** 1,754 static Zero-JS Pokédex species pages per language (`pt-BR` and `en`, 3,508 total) with 100% IV CP tables, defensive type effectiveness, official Brazilian Portuguese APK move names (`moves-pt.json`), legacy move badges, and 1-click Raid Simulator deep links; interactive searchable Pokédex, Moves catalog, and dual-type effectiveness chart.
- **Tools Workbench (`/pt/tools`, `/en/tools`):** PvP Stat Product Ranker (`Great`, `Ultra`, `Master` leagues across all 4,096 IV spreads), official `pt-BR`/`en` Pokémon GO Search String Builder, Stardust/Candy/XL Power-Up Calculator, and local offscreen-Canvas `IV Vision` appraisal bar reader.
- **Master Guide v2.1.1 Governance & Mechanical Enforcement:** Operational constitution (`AGENTS.md`), project charter (`docs/PROJECT.md`), consolidated ADR index (`docs/DECISIONS.md`), 4D gate tracking (`docs/PROGRESS.md`), architectural fitness runner (`scripts/check-architecture.mjs`), mathematical/monotonicity/oracle invariant suite (`packages/engine/src/invariants.test.ts`), and Write-Audit-Publish ETL circuit breakers (`packages/data/scripts/build-data.mjs --dry-run`).
- **SEO & Accessibility Hardening:** `WebApplication` and `BreadcrumbList` JSON-LD structured data, skip-to-content navigation, 2-step confirmation on destructive clears, actionable empty-filter recovery states, WAI-ARIA APG tabs/groups, and `320px` mobile reflow verification.

### Changed
- **Ecosystem Monorepo Architecture:** Migrated from single-package Vite SPA to `pnpm` workspaces (`@raid-lab/{data,engine,i18n,ui}` + `apps/web` on Astro 6 + React 19 Islands + Tailwind CSS 4) hosted on Cloudflare Pages (`https://raid-lab.pages.dev/`) under `hiagoyanes/raid-lab`, preserving legacy `/#s=` links via `/root-redirect.js`.
- **Hardened Boundaries:** Added strict prototype-pollution, payload-length, and `NaN`/`Infinity` guards across `#s=` URL parsing, `localStorage` readers, Canvas downscaling (`<= 15 MB`), and data download timeouts (`AbortSignal.timeout`).

### Removed
- Retired legacy Google AI Studio single-SPA sync artifacts (`metadata.json`, `DISABLE_HMR`) in favor of reproducible local/CI builds (`ADR-002`).

## [1.0.0] - 2026-11-28

### Added
- Bilingual (`pt-BR` / `en`) Pokémon GO Raid DPS/TDO/TTW battle simulator with weather, Mega/Primal ally boosts, friendship, Party Power, Shadow raids, dodging, and best/average/worst boss moveset scenarios.
- Web Worker Top Counters ranking across all species with Mega, Shadow, Elite TM, and unreleased filters.
- Saved Team management with local Poke Genie CSV import (including `Charge Move 2`), Moveset Ranking, Side-by-Side Comparison, and transparent `"How we calculate"` methodology tab.
- Vitest coverage gates (`>= 95%` lines on engine and state), `oxlint`, Prettier, and Playwright headless smoke E2E in CI.
