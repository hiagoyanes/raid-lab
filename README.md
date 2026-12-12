# Raid Lab

[![CI](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/hiagoyanes/raid-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)

**[Open Raid Lab: raid-lab.pages.dev](https://raid-lab.pages.dev/)** · [Leia em português](README.pt-BR.md)

A bilingual (`pt-BR` & `en`), ad-free, zero-login Pokémon GO tactical workbench built with the **Pokémon GO Tactical** design system: **Calibrated Raid Simulator (Lv 1–53 Mega Lv 4 + Monte Carlo)**, **Web Worker Top Counters**, **9:16 WhatsApp/Stories Card PNG Studio (Raids + Active Dynamax/Gigantamax)**, **Base-Grouped Static Pokédex (`3,553` pages)**, **LeekDuck-style Live Events Board**, **Max Battle Lab**, and a **Tools Workbench** (**PvP Ranker + Top 30 IV Table**, **ROI Investment Planner**, **Search Strings**, **Power-Up Calculator**, and local **IV Vision**).

![Raid Lab Desktop Raid Simulator: Mega Rayquaza vs Mega Slowbro](docs/images/desktop.png)

## Weekly plan and quality

Open [/en/week/](https://raid-lab.pages.dev/en/week/) and check the rotation date. Press `/` to find bosses, species, types and moves. The lobby planner uses a validated `#l=` fragment. Compressed Box backups contain nicknames and are unencrypted. Share only with trusted recipients.

`pnpm run check` includes sprite validation, Astro Check, localization and 20 golden scenarios. Use `pnpm run test:e2e` and `node scripts/lighthouse.mjs` with Chromium installed. On Windows use `$env:npm_config_shell_emulator='true'` with pnpm 10. See the [audit](docs/AUDIT_REPORT.md) for measurements and limitations.

## About This Project

Raid Lab is an open-source personal study and engineering portfolio project. It is **non-commercial**: 100% free to use, with zero ads, zero paywalls, zero required accounts, and analytics off by default. It is an unofficial fan project, not affiliated with or endorsed by Niantic, Scopely, Nintendo, Creatures, GAME FREAK, or The Pokémon Company.

The engineering goal is to demonstrate end-to-end software craftsmanship under strict mechanical guardrails: pure deterministic game math isolated from UI, build-time multi-source ETL with committed fallbacks and *Write-Audit-Publish* circuit breakers, zero-JS static content pages alongside interactive React 19 Islands, and automated architectural fitness, coverage, and WCAG 2.2 AA E2E gates.

## Engineering Highlights

| Pillar | Implementation |
| --- | --- |
| **Zero-Runtime-API Architecture** | `$0/month` static hosting on Cloudflare Pages; all `1,754` Pokémon, `364` moves, and `3,553` pages are pre-rendered at build time. |
| **Strict Package DAG** | `data -> engine -> i18n -> ui -> web` enforced mechanically by `scripts/check-architecture.mjs` (zero React/DOM/network in `@raid-lab/engine`). |
| **Off-Thread Simulation** | Deterministic Monte Carlo raid simulator & full-dex Top Counters ranking run inside dedicated Web Workers (`worker-src 'self'`). |
| **100% Client-Side Media** | HTML5 Canvas 9:16 **Card PNG Studio** (custom community logo via `data:` URI) and **IV Vision** appraisal bar reader never upload images. |
| **Quality & A11y Gates** | TypeScript 7 (`strict`), `oxlint --deny-warnings`, Vitest (`245` tests, `>= 95%` coverage), CSP build gate, and Playwright + `@axe-core/playwright` (0 WCAG 2.2 AA violations). |

## Delivered Modules & Gallery

- **Weekly Tactical Hub (`/`):** Active high-tier Raid Bosses with Free vs. Premium Pass verdicts, Mega Candy XL optimizer, and quick links into the Raid Simulator.
- **Calibrated Raid Simulator (`/raids`):** 12-column desktop split workbench with sticky above-the-fold verdict, calibrated `eDPS`/`DPS`/`TDO`/`TTW` math v2 (pinned against GO Hub / Pokebattler benchmarks), Monte Carlo win-rate worker, Lv 1–51 (Best Buddy) and **Lv 53 (Mega Level 4)** support, Party Power, Shadow & Super Mega protocols, floating Quick Pokédex modal, and local Poke Genie CSV import.
- **Top Counters (Web Worker):** Ranks every species off the main thread with official Pokémon GO circular type emblems, segmented `EnergyBarIndicator` charge bars, and proportional `%` performance bars.
- **Static Pokédex, Live Events & Max Lab (`/dex`, `/events`, `/max`, `/moves`, `/types`):** Paginated 72-item Pokédex with base-species grouping, alternate-forms/Mega toggle, collapsible type/gen filters, HD artwork, 18-type defense matrix, connected evolution trees, LeekDuck-style event banners, and Max Battle rotation/cost studio.
- **Tools Workbench (`/tools`):**
  - **PvP Ranker:** Evaluates all `4,096` IV combinations across Great/Ultra/Master leagues + IV floors, with an interactive **Top 30 PvP IVs** table (`#`, `Lvl`, `CP`, `Atk/Def/Stam IV`, `Perfect%`, `PvP Stats`, `Stat Prod%`).
  - **Card PNG Studio:** Live 9:16 phone preview & 1-click PNG export for active **Raids** and **Dynamax/Gigantamax** bosses, with Pokémon artwork, RaidLab signature, **community logo upload**, **meeting location**, and 1-click **Search String** / **WhatsApp** copy.
  - **ROI Investment Planner, Search Strings, Power-Up Calculator & IV Vision.**

<p align="center">
  <img src="docs/images/home.png" alt="Weekly Tactical Hub and Mega Candy XL Optimizer" width="49%">
  <img src="docs/images/counters.png" alt="Top Counters ranking with official GO type icons and energy bars" width="49%">
</p>
<p align="center">
  <img src="docs/images/tools.png" alt="Card PNG Studio with live 9:16 preview in Tools" width="66%">
  <img src="docs/images/mobile.png" alt="Raid Simulator mobile layout (390px)" width="26%">
</p>

## Architecture & ETL Pipelines

### Monorepo Package DAG & Runtime Islands

```mermaid
flowchart LR
  DATA["@raid-lab/data<br/>1,754 Pokémon · 364 Moves · Snapshots"] --> ENGINE["@raid-lab/engine<br/>Pure PvE, PvP, Power-Up & Max Math"]
  ENGINE --> I18N["@raid-lab/i18n<br/>Official pt-BR & en Dictionaries"]
  I18N --> UI["@raid-lab/ui<br/>Pokémon GO Tactical + Official GO Icons"]
  UI --> WEB["apps/web<br/>Astro 6 Static + React 19 Islands"]
  WEB --> WORKERS["Web Workers<br/>Monte Carlo & Top Counters"]
  WEB --> CANVAS["Client Canvas<br/>9:16 PNG Card Studio & IV Vision"]
```

### Build-Time ETL (Write-Audit-Publish)

```mermaid
flowchart LR
  GM["Game Master + PvPoke + APK pt-BR"] --> ETL["build-data.mjs"]
  LD["LeekDuck / ScrapedDuck"] --> EV["build-events.mjs"]
  ETL --> AUDIT{"Schema & Ref Audit"}
  EV --> AUDIT
  AUDIT -->|Pass| SNAP["Atomic Snapshot & JSON Write"]
  AUDIT -->|Fail| FALLBACK["Keep Committed Snapshot (Exit 1)"]
  SNAP --> ASTRO["Astro Build (3,553 Pages + CSP Gate)"]
```

## Getting Started

Requires **Node.js 22+** (`.node-version`) and **pnpm 10+** (`corepack enable`).

```bash
pnpm install --frozen-lockfile
pnpm run dev      # http://localhost:3000
```

### Canonical CLI Scripts

| Command | Purpose |
| --- | --- |
| `pnpm run dev` | Start the Astro dev server (`apps/web`) |
| `pnpm run build` | Build static production output into `apps/web/dist/` |
| `pnpm run preview` | Serve the production build locally |
| `pnpm run lint:arch` | Run mechanical architectural fitness, boundary & `pt-BR` glossary checks |
| `pnpm run lint` | Run `lint:arch` + `tsc --noEmit` + `oxlint --deny-warnings` |
| `pnpm run format` / `format:check` | Format or check formatting with Prettier |
| `pnpm test` / `pnpm run test:coverage` | Run Vitest unit & invariant suites (`245` tests, `>= 95%` coverage gate) |
| `pnpm run test:e2e` | Run Playwright headless E2E + `@axe-core/playwright` WCAG 2.2 AA suite |
| `pnpm run check` | Full local/CI pre-merge gate (`lint` + `format:check` + `test:coverage` + `build`) |
| `pnpm run data` | Refresh game data from upstream mirrors (`--offline` for snapshots; `--dry-run` to audit without writing) |
| `node packages/data/scripts/build-events.mjs` | Refresh LeekDuck/ScrapedDuck event banners and active raid rotation (`--offline` or `--dry-run`) |

To remove a local checkout cleanly, delete the cloned directory (and optionally clear `raidlab_*` keys in browser `localStorage` for `localhost`).

## Documentation

- [AGENTS.md](AGENTS.md): Operational constitution and unified authority contract
- [PRODUCT.md](PRODUCT.md): Product mission, core surfaces, and zero-login principles
- [DESIGN.md](DESIGN.md): `Pokémon GO Tactical` design system, WCAG 2.2 AA tokens, and Pokémon GO-native UI contracts
- [docs/PROJECT.md](docs/PROJECT.md): Project charter, risk triage, domain glossary, and topology
- [docs/DECISIONS.md](docs/DECISIONS.md) & [docs/decisions/](docs/decisions/README.md): Architectural Decision Records (One-Way Doors)
- [docs/PROGRESS.md](docs/PROGRESS.md): Integration status and deferred verification
- [docs/dps-model.md](docs/dps-model.md): Complete raid battle formulas, Game Master constants, and community-measured assumptions
- [docs/data.md](docs/data.md): Multi-source ETL pipeline, snapshots, Write-Audit-Publish checks, and `data-notes.json`
- [docs/maintaining.md](docs/maintaining.md): Cloudflare Pages deployment, rollback procedure, CI automation, and optional analytics
- [CHANGELOG.md](CHANGELOG.md): Versioned release history

## Known Limitations & Feedback

Raid boss HP, boss CPM, and Party Power charge rates are not published in the Pokémon GO Game Master and rely on community-measured estimates documented in [docs/dps-model.md](docs/dps-model.md); treat TTW and trainer counts as comparative rankings rather than exact server-tick fight durations.

Report calculation discrepancies or suggest features in [GitHub Issues](https://github.com/hiagoyanes/raid-lab/issues/new/choose). Never paste personal Poke Genie CSV files or private tokens in public issues — share a `#s=` simulation link instead.

## Author & License

Created by Hiago Yanes ([@hiagoyanes](https://github.com/hiagoyanes)) as an engineering study and portfolio project.

Source code is licensed under the [MIT License](LICENSE). Pokémon and Pokémon GO names, game data, icons, and artwork are trademarks and copyrights of Niantic, Scopely, Nintendo, Creatures, GAME FREAK, and The Pokémon Company, used here strictly in a non-commercial fan context and not covered by the MIT License.
