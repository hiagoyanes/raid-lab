# Architectural & Product Decisions (`DECISIONS.md`)

Canonical index of **One-Way Doors** and intentional `[SHOULD]` deviations (`D3.01`), including explicit **re-evaluation triggers**. Detailed topic notes remain in [`docs/decisions/`](decisions/README.md).

---

## ADR-001 — Non-Commercial Fan Portfolio Scope & Zero Telemetry Tracking
- **Date:** 2026-11-28 · **Status:** Accepted · **Details:** [product-scope.md](decisions/product-scope.md)
- **Decision:** Keep Raid Lab 100% free, ad-free, paywall-free, and free of tracking cookies, using only cookieless aggregate pageview counts (Umami Cloud). Code is MIT; Pokémon names/data/sprites remain IP of Niantic / Nintendo / The Pokémon Company.
- **Why:** Portfolio demonstration of high-craft AI-assisted engineering without commercial IP conflict or dark patterns.
- **Review Trigger:** Only if hosting costs exceed `$20/month` at sustained scale or if non-IP generic cloud utilities are spun off separately.

## ADR-002 — Static-First `pnpm` Monorepo with Astro Islands on Cloudflare Pages
- **Date:** 2026-11-28 · **Status:** Accepted · **Details:** [product-scope.md](decisions/product-scope.md)
- **Decision:** Use native `pnpm` workspaces (`@raid-lab/{data,engine,i18n,ui}` + `apps/web` on Astro 6 + React 19 Islands) deployed statically to Cloudflare Pages (`raid-lab.pages.dev`), retiring Google AI Studio single-SPA hooks after `v1.0.0` and skipping Turborepo initially.
- **Why:** Delivers 0-JS HTML for 3,500+ Pokédex/content pages (SEO + instant mobile load), unlimited free static bandwidth, real HTTP security headers (`_headers`), and sub-second type-checking via `oxlint` + `tsc` without extra build daemons.
- **Review Trigger:** Add Turborepo only if full CI build exceeds ~60s; enable Astro Cloudflare SSR adapter only in Phase 5 when authenticated forum/sync routes are introduced.

## ADR-003 — Strict Acyclic Package DAG & Pure Deterministic Engine (`Least Agency`)
- **Date:** 2026-11-29 · **Status:** Accepted · **Details:** [battle-model.md](decisions/battle-model.md), [dps-model.md](dps-model.md)
- **Decision:** Enforce a strict unidirectional dependency graph (`data -> engine -> i18n -> ui -> web`) mechanically via `scripts/check-architecture.mjs`. `@raid-lab/engine` has zero React, DOM, storage, or network access, and zero runtime LLM usage (`Least Agency`). Every constant cites its Game Master key or is disclosed as `"community-measured"`.
- **Why:** Pure functions run identically in Node build scripts, Vitest, React components, and Web Workers with >=95% line coverage and zero hallucination risk.
- **Review Trigger:** Never weaken engine purity; new battle modes (such as Phase 3 `Max Lab`) must be added as pure submodules inside `@raid-lab/engine`.

## ADR-004 — Multi-Source Build-Time ETL with Committed Snapshots & Write-Audit-Publish
- **Date:** 2026-11-29 · **Status:** Accepted · **Details:** [game-data.md](decisions/game-data.md), [data.md](data.md)
- **Decision:** Ingest Game Master (`alexelgt` -> `PokeMiners`), `PvPoke`, and `PokeMiners` `pt-BR` APK texts at build/CI time only, persisting trimmed fallbacks in `packages/data/snapshots/` and validating data contracts (minimum counts, referential integrity, atomic writes) before publishing JSON to `packages/data/src/`.
- **Why:** Community mirrors occasionally go stale or disappear; committed snapshots + Write-Audit-Publish guarantee reproducible offline builds and prevent truncated upstream files from corrupting production.
- **Review Trigger:** Add `ScrapedDuck` + curated `boss-tiers.json` sources in Phase 3 following the exact same fallback + snapshot + contract check pattern.

## ADR-005 — URL Hash (`#s=`) & `localStorage` Compatibility Contract
- **Date:** 2026-11-28 · **Status:** Accepted · **Details:** [poke-genie-import.md](decisions/poke-genie-import.md), [security.md](decisions/security.md)
- **Decision:** Encode shared raid simulations as Base64URL diffs under `#s=` (capped in size and sanitized against prototype pollution and unknown IDs at read time) and preserve legacy `/#s=...` links via `/root-redirect.js`. Keep Poke Genie CSVs and `IV Vision` screenshots 100% local in browser memory/`localStorage`.
- **Why:** `#s=` never sends user state to servers, works offline, and keeps existing shared links alive across the SPA-to-Astro migration.
- **Review Trigger:** When Phase 5 introduces optional cloud sync and forum embeds, version any persisted cloud schema with Drizzle migrations while keeping `#s=` backwards-compatible.

## ADR-006 — Apple Frosted Glass Visual System, Brand Mark & Official `pt-BR` Terms
- **Date:** 2026-11-28 · **Status:** Superseded by ADR-010 (2026-12-05) for glass surfaces; `BrandPokeballIcon` & `pt-BR` glossary retained · **Details:** [visual-identity.md](decisions/visual-identity.md), [ui-conventions.md](decisions/ui-conventions.md)
- **Decision:** Maintain the luminous Apple Frosted Glass palette (`Plus Jakarta Sans` + `JetBrains Mono` with `tabular-nums`), keep `BrandPokeballIcon` per owner decision (2026-11-28), forbid field/header captions in favor of `InfoTip` bubbles, and enforce official Brazilian Portuguese Pokémon GO terminology mechanically.
- **Why:** High information clarity on phone screens without visual clutter or generic AI-slop styling.
- **Review Trigger:** Phase 3 `Max Lab` introduces a dedicated Crimson/Magenta accent (`#f43f5e` / `#d946ef`) on top of the same Frosted Glass primitives to distinguish 3-Pokémon Max squads from 6-Pokémon Raid teams.

## ADR-007 — Hybrid Battle Engine v2 (Calibrated `eDPS` + Seeded Monte Carlo)
- **Date:** 2026-12-04 · **Status:** Accepted · **Details:** [dps-model.md](dps-model.md)
- **Decision:** Upgrade `@raid-lab/engine` to a two-tier pure model: (A) calibrated analytical `eDPS` with ally-only Mega/Primal boosts (removing self-boost), Boss STAB, expected death energy loss, 2.5s average swap/relobby downtime per life, and 18-fast-move Party Power 2–4 charge rates with moveset-inversion detection; and (B) a deterministic seeded Monte Carlo discrete simulator (`mulberry32` + FNV-1a seed hash) running in a Web Worker for heterogeneous 6-Pokémon teams, boss energy AI, Shadow Enrage (8 Purified Gems), and Super Mega shields.
- **Why:** Aligns Raid Lab numbers with DialgaDex (`eDPS`) and Pokébattler (`Estimator`) while keeping shared `#s=` links 100% reproducible (`Overlay G`) and zero-backend (`P1`).
- **Review Trigger:** Re-calibrate constants whenever Niantic/Scopely changes Raid turn duration, Party Power charge counts, or Shadow/Super Mega raid parameters.

## ADR-008 — Two-Tier Visual Asset Architecture (Local Sprites + HD Official Artwork + Official GO Icons)
- **Date:** 2026-12-04 · **Status:** Accepted & Implemented (PRs #13, #14, #16)
- **Decision:** Default `<PokemonIcon>` and hero showcases to HD Official Artwork (PokeAPI CDN with Showdown HOME + local WebP fallback), upgrade unmapped Legends Z-A Mega local sprites to `256×256` WebP in `apps/web/public/sprites/`, and bundle 18 official circular Pokémon GO type emblems (`apps/web/public/assets/go/types/*.webp`), colorful Best Buddy ribbon, and real T1/T3/T4/T5/T6/T7 raid egg WebP assets.
- **Why:** Delivers PokémonDB/official Pokédex visual clarity without bloating the Git repository by 40–100 MB or adding paid storage.
- **Review Trigger:** Mirror artworks to a dedicated Cloudflare R2 bucket (`$0` free tier) if upstream GitHub CDN latency or rate limits ever degrade field performance.

## ADR-009 — Streamlined Tactical Navigation Preserving Legacy SEO Routes
- **Date:** 2026-12-04 (Updated 2026-12-06 in PR #16) · **Status:** Accepted & Implemented
- **Decision:** Unify `PortalHeader.astro` and `AppHeader.tsx` around one global top bar (`Home`, `Raids`, `Max Battles`, `Pokédex`, `Events`, `Tools`, and a zero-JS `More` menu for `Moves`/`Types`), placing Investment ROI inside `Tools` (while keeping `/roi` alive) and moving `/raids` tool sub-tabs into an in-page bar.
- **Why:** Eliminates dual-header hierarchy confusion, centers navigation on player decisions, and preserves every existing SEO slug, bookmark, and E2E route.
- **Review Trigger:** Revisit only if a new top-level product pillar is introduced.

## ADR-010 — `GO-Tactile Clean` Design System & Pokémon GO-Native Controls
- **Date:** 2026-12-05 · **Status:** Accepted & Implemented (PR #16) · **Details:** [DESIGN.md](../DESIGN.md)
- **Decision:** Retire heavy `backdrop-blur` frosted-glass cards in favor of `GO-Tactile Clean` — crisp solid outdoor-legible surfaces (`#F3F7F6`/`#FFFFFF` Light, `#0B1315`/`#111C1F` Dark, `1px` `#CFE0DD`/`#23383D` borders), WCAG 2.2 AA (`>= 4.5:1`) calibrated tokens (`#0E7C6B` GO Teal CTA, `#0369A1` Electric Blue, `#BE185D` Mega Magenta), `EnergyBarIndicator`, `CostTrayPill`, thin-underline tabs, and a 12-column `/raids` desktop split workbench, while retaining `BrandPokeballIcon`.
- **Why:** Improves outdoor sunlight readability and data density on mobile and desktop while speaking Pokémon GO's native visual language.
- **Review Trigger:** Re-evaluate only if a major platform-wide rebrand is requested.

## ADR-011 — Zero-Backend WhatsApp/Campfire Tactical Card Studio (`WeeklyCardStudio`)
- **Date:** 2026-12-06 · **Status:** Accepted & Implemented (PR #16) · **Details:** [PRODUCT.md](../PRODUCT.md)
- **Decision:** Embed a client-side `WeeklyCardStudio` (`client:visible` on Home Hub) backed by `@raid-lab/engine` and HTML5 Canvas (`tacticalCardCanvas.ts`) so community organizers can select any active raid boss, customize event title/counter count/Party Power/Mega Candy XL/1-line tactical rule/group footer, and export a vertical `1080×1920` PNG card, WhatsApp/Campfire formatted brief, or boss-specific Search String in 1 click with zero server runtime.
- **Why:** Directly solves weekly community coordination in Brazilian/LATAM WhatsApp & Campfire groups on a `$0/month` static stack.
- **Review Trigger:** Add live inline canvas preview or additional aspect ratios if organizers request them.
