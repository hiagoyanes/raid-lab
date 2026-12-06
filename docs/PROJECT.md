# Raid Lab — Project Charter, Architecture & Domain Specification

Canonical project reference (`docs/PROJECT.md`), maintained in sync with the codebase per the AI-Driven Software Engineering Master Guide v2.1.1 (*Pre-Skills Editorial Freeze*, 2026-11-29).

---

## 1. Governance Framing (`Gate G0`)

- **Operational Mode:** Brownfield Evolutionary Monorepo (Modes 2, 4, 9 — Feature, Refactoring/Hardening, Day-2 Maintenance). Part IV (`[PREF]` default greenfield stack) is **excluded** in favor of established repository conventions.
- **Ceremony Profile:** **`P1` (Low Operational Risk — Static-First, Zero PII)** through Phase 8; escalates to **`P2` (Operational Multi-User Product)** only if optional OAuth, cloud sync, and community forum are activated in Phase 9 (currently deferred).
- **9 Risk Dimensions Triage:**
  1. *Technical / Algorithmic Complexity:* **High** — hybrid PvE battle engine (calibrated analytical `eDPS` + deterministic seeded Monte Carlo discrete simulator in Web Worker), 1,754-species counter ranking, 4,096-spread PvP Stat Product ranking, client-side Canvas pixel sampling (`Overlay G` active).
  2. *Data Sensitivity:* **Low** (zero server-side PII; Poke Genie CSVs and screenshots stay 100% in browser memory/`localStorage`; cookieless aggregate analytics via Umami). Escalates to **Moderate** in Phases 4–5.
  3. *External Exposure:* **Moderate** — public web surface + client-side parsing of untrusted URL hashes (`#s=`), `localStorage`, CSV files (<=20 MB), and user screenshots.
  4. *Failure Impact:* **Low-Moderate** — non-commercial fan study/portfolio tool; inaccurate math harms user trust and portfolio credibility, mitigated via source-pinned tests and explicit estimate disclosures.
  5. *Scale, Latency & Concurrency:* **Moderate** — 3,523+ static pages on global CDN; heavy rankings isolated in Web Workers to preserve mobile INP <= 200 ms.
  6. *Variable Financial Exposure:* **Low** — Cloudflare Pages Free unlimited static bandwidth; zero paid runtime APIs (`Least Agency` applied: 0 runtime LLM calls).
  7. *Irreversibility (One-Way Doors):* **Moderate** — shared `#s=` URL format, `localStorage` keys, and canonical `/pt/dex/[id]` & `/en/dex/[id]` SEO slugs (`docs/DECISIONS.md`).
  8. *Local / Device Surface:* **Moderate** — phone-first web UI + Node.js CLI data scripts (`Overlay B.4` CLI ergonomics).
  9. *AI Autonomy:* **None at runtime** (`Least Agency`: deterministic engine handles all calculations); **Assisted offline via PR** for data/editorial workflows in Phase 4 (`Overlay A` gated for Phase 4).
- **Active Domain Overlays:**
  - **`Overlay E` (Public Web, Content & SEO):** Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`), canonical/hreflang tags, `JSON-LD` structured data, sitemap.
  - **`Overlay F` (Data Engineering & ETL):** Raw snapshot preservation (`packages/data/snapshots/`), idempotent rebuilds, Write-Audit-Publish circuit breakers in `build-data.mjs`.
  - **`Overlay G` (Scientific / Mathematical Simulation):** Explicit units (seconds vs. milliseconds), float tolerance comparisons, degenerate move safety (`power = 0`), analytical oracle & monotonicity invariants.
- **Containment & Autonomy Pact:**
  - Local agents run under OS sandboxing (`ai-jail` Bubblewrap + Landlock + seccomp masking `.env*` and `*.csv`, or IDE sandbox) with session continuity via `ai-memory`.
  - **Autonomous within approved scope:** local code, pure engine modules, tests, static pages, docs, local branch commits.
  - **Requires prior human approval:** scope changes, new external npm packages, destructive data/schema changes, paid external services, `git push` / PR merges / production deploys.

---

## 2. Problem, Actors, Scope & Anti-Scope (`Gate G1`)

- **Problem (Job to Be Done):** Pokémon GO players face fragmented, English-only, login-gated or paywalled tools (*Pokébattler* for Monte Carlo raid sims, *DialgaDex* for quick eDPS rankings without PT-BR, *Poke Genie* for mobile overlays, and scattered spreadsheets for Max Battles). Raid Lab positions itself as a **Tactical Raid & Max Battle Investment Planner** — 100% web, zero login, zero overlay, shareable by URL, and built natively in **official Brazilian Portuguese (`pt-BR`) and English (`en`)** on a `$0/month` static architecture.
- **Actors:**
  - *Primary:* Mobile and desktop Pokémon GO trainers (Brazil & global) checking raid counters, Pokédex CP/weaknesses, PvP ranks, search strings, and team DPS in the field.
  - *Secondary:* Technical reviewers and engineers inspecting the open-source AI-assisted engineering architecture.
  - *Operator:* Single maintainer (Hiago Yanes) reviewing automated data/editorial PRs.
  - *External Data Sources (build-time only):* Game Master mirrors (`alexelgt/game_masters`, `PokeMiners/game_masters`), `PvPoke`, and `PokeMiners/pogo_assets` APK localizations/sprites.
- **Current Scope (Delivered through Strategic Pivot R0–R6 & GO-Tactile Clean, PRs #13–#16):**
  - **Weekly Tactical Hub & WhatsApp/Campfire Card Studio (`/pt/`, `/en/`):** Active high-tier raid bosses with Free vs. Premium Pass verdicts, Mega Candy XL optimizer, and an editable per-boss Search String & vertical PNG Card (`1080×1920`) generator for WhatsApp/Campfire/Stories.
  - **Raid Simulator v2 (`/pt/raids`, `/en/raids`):** 12-column desktop split workbench with sticky above-the-fold verdict, calibrated `eDPS`/DPS/TDO/TTW math, seeded Monte Carlo Web Worker, Lv 1–51 (Best Buddy) and **Lv 53 (Mega Level 4)** support, Web Worker Top Counters with official GO circular type icons and `EnergyBarIndicator`, floating Quick Pokédex modal, Shareable Lobby Planner (`#l=`), Saved Team with Poke Genie CSV import (`Charge Move 2`), Moveset Ranking, Side-by-Side Comparison, and transparent methodology tab.
  - **Base-Grouped Static Pokédex & Reference (`/dex`, `/dex/[id]`, `/moves`, `/types`):** 1,754 static species pages per language (3,508 species pages total, `0 KB` client JSON), base-species grouped Pokédex grid with `+N forms` badges, connected Evolution/Form/Mega trees, 100% IV CP tables, official `pt-BR` APK move names, and 1-click simulation deep links.
  - **Tools Workbench (`/pt/tools`, `/en/tools` & `/roi`):** PvP Stat Product Ranker (Great/Ultra/Master), Stardust/Candy XL/Elite TM Investment ROI Planner, Official `pt-BR`/`en` Search String Builder, Power-Up Calculator, and local Canvas `IV Vision`.
  - **Live Events & Max Lab (`/events`, `/max`):** Validated ScrapedDuck/LeekDuck event schedule with banner thumbnails and category pills, 48h raid rotation with official fallback, and Max Battle Tactical Studio (3-role rotation, 0.5s charger audit, Dmax→Gmax future-proofing, MP cost ROI).
  - **Guides, Weekly Digest & Engineering Showcase (`/guides`, `/engineering`):** Build-time MDX guides backed by `@raid-lab/engine`, bilingual architecture case study, offline-first field PWA, and automated daily data / weekly digest PRs.
- **Explicit Anti-Scope (Out of Scope Now):**
  - No mandatory login, accounts, monetization, ads, paywalls, billing, or third-party tracking cookies.
  - No Niantic/PTC account login, mobile screen overlays, game traffic interception, or spoofing utilities.
  - No server-side screenshot uploads, runtime LLM calls, or backend database (`P2` cloud sync/forum remains deferred).

---

## 3. Domain Glossary & Measurable NFRs (`Gates G1 / G2 / G3`)

### Official Terminology (`pt-BR` <-> `en`)
| Concept (`en`) | Official Game Term (`pt-BR`) | Forbidden Literal Translations |
|---|---|---|
| Raid / Shadow Raid | Reide / Reide Sombrosa | Raid Sombria |
| Fast Attack / Charged Attack | Ataque Ágil / Ataque Carregado | Golpe Rápido / Golpe Carregado |
| CP / HP | PC / PS | CP / Vida |
| Shadow / Purified / Lucky / Shiny | Sombroso / Purificado / Sortudo / Brilhante | Sombrio (Dark type!) |
| Stardust / Candy / Candy XL | Poeira Estelar / Doce / Doce GG | Poeira Estrelar / Doce XL |
| Elite TM / Legacy Move | MT de Elite / Legado | Golpe de legado |
| Friendship (1–4) | Bom amigo / Ótimo amigo / Ultra-amigo / Melhor amigo | Grande amigo |

### Units & Temporal Semantics
- **Durations & Raid Clocks:** Stored and computed in **seconds (`number`)** inside `@raid-lab/engine` (converted from Game Master `*Ms` fields once in `build-data.mjs`).
- **Timestamps:** Build/refresh instants (`generatedAt`) use ISO-8601 **UTC** (`YYYY-MM-DDTHH:mm:ss.sssZ`). Future Phase 3 local-time events (`10:00–20:00` local) will distinguish floating local wall-clock times from global UTC instants (`D3.03`).
- **Exact Quantities:** IVs (`0..15`), CP (`>= 10`), Stardust, Candy, and XL Candy are exact integers; levels step by `0.5` in `[1.0, 51.0]` for standard Pokémon and up to `53.0` for Mega Level 4 (`MAX_MEGA_LEVEL = 53`).

### Measurable Non-Functional Targets
- **Engine & State Test Coverage:** `>= 95%` statements, lines, and functions; `>= 85%` branches (`vitest.config.ts`).
- **Static Content Payload:** `0 KB` of bundled game JSON shipped to client on `/dex/[id]` species pages (rendered purely to HTML at build time).
- **Responsiveness:** Heavy Top Counters ranking runs off the main thread in a Web Worker (`INP <= 200 ms` target); respects `prefers-reduced-motion: reduce`.
- **Accessibility:** WCAG 2.2 Level AA (`:focus-visible`, skip link, keyboard navigation, programmatic form labels, distinct empty/no-match states).
- **Hosting Budget:** `$0/month` on Cloudflare Pages Free (`raid-lab.pages.dev`).

---

## 4. Monorepo Topology & Canonical Source Matrix (`Part V.2`)

```text
raid-lab/
├── apps/web/               # Astro 6 + React 19 Islands + Tailwind CSS 4 (SSG routes & client state)
├── packages/
│   ├── data/               # Game Master, PvPoke, APK pt-BR texts, sprites, snapshots & ETL scripts
│   ├── engine/             # Pure deterministic math (PvE raid model, PvP rank, Power-Up, Search Strings)
│   ├── i18n/               # Bilingual UI dictionaries (pt-BR & en), move/species localization & method prose
│   └── ui/                 # GO-Tactile Clean design system (DESIGN.md), accessible controls & official GO icons
├── e2e/                    # Playwright headless smoke & integration suite against built preview
├── scripts/                # Repo-wide mechanical fitness functions (`check-architecture.mjs`)
└── docs/                   # Living documentation (`PROJECT.md`, `PROGRESS.md`, `DECISIONS.md`, `decisions/`)
```

| Project Truth | Canonical Primary Source | Consumers / Pointers |
|---|---|---|
| Executable build/lint/test commands | Root `package.json` | `AGENTS.md`, `.github/workflows/ci.yml` |
| Operational agent rules & authority contract | `AGENTS.md` | `CLAUDE.md`, `GEMINI.md` (`@AGENTS.md`) |
| Product mission & core surfaces | `PRODUCT.md` | Design reviews, roadmap |
| Visual system, WCAG 2.2 AA tokens & UI contracts | `DESIGN.md` | `packages/ui/src/styles/glass.css`, PR reviews |
| Vision, scope, glossary & architecture | `docs/PROJECT.md` | PRs, onboarding |
| Integration status and deferred verification | `docs/PROGRESS.md` | Session start/end |
| Architectural & one-way-door decisions | `docs/DECISIONS.md` (+ topic details in `docs/decisions/`) | Code comments, PR reviews |
| Release history & compatibility notes | `CHANGELOG.md` | GitHub Releases, user onboarding |
| Game constants & battle formulas | `packages/engine/src/` + `docs/dps-model.md` | `packages/i18n/src/method.ts` |
| Module boundary & glossary enforcement | `scripts/check-architecture.mjs` | `pnpm run check` in local dev & CI |
