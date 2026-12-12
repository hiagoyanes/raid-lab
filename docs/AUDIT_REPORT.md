# RaidLab audit · 535a6af

## Phase 0 · local Windows baseline

Node 24.22.1, pnpm 10.34.9 with shell emulator, frozen lock. Clean check (0), 219 tests, 3,533 HTML pages, four CSP hashes. No production measurements.

- Astro 6 builds pt and en routes for home, dex/[id], events, guides, raids, max, roi, tools, types, moves, engineering and localized privacy. No dedicated boss or week route. MDX and sitemap run at build time. Tailwind emits CSS. React islands and two workers load the derived catalogue. The CSP integration reads HTML and CSS once after render for safety. No duplicate rendering found.
- gzip bytes (Node defaults), HTML / serialized island props + JSON-LD: raids PT 3044 / 111, EN 3018 / 106, dex/mewtwo PT 6866 / 190, EN 6744 / 190. No raw GM. **Do not interpret inline numbers as total route transfer**. All emitted JS compressed individually totals 463333 B, including shared TypeIcon 108324, client 65967, RaidApp 39962, Monte Carlo worker 85648 and ranking worker 85170. Catalogue duplication in workers exceeds the 50 KiB data target in aggregate. Split on interaction and measure network separately.
- build-data.mjs merges GM, PvPoke and APK texts, audits and atomically replaces individual outputs. build-events.mjs maintains ScrapedDuck snapshot. Weekly workflow drafts Markdown only. GM count checks miss malformed individual records. No direct ob* key dependency found.
- 1172 mapped sprites (3445936 bytes), 1110 at 96px, one 160px, 61 at 256px. 58 exceed 8192 B, maximum 23712. No orphans or missing released sprites. 87 unmapped unreleased records (pokemon.json minus sprites.json). No missing literal icon references. raid-logo and mega-raid-logo appear unused, pass icons resolve dynamically. No dedicated XL, Max, Party or Primal set.
- Both READMEs give port 4321 instead of 3000. English omits lobby hash and PT defers CLI reference to EN. Both describe static rendering too broadly. Top-level translation parity passes. Nested parity needs a regression gate.
- stats.ts floors half power × attack / defense × modifiers then adds one. battleModel.ts uses damage energy, fractional casts and TDO / (lifetime + 2.5s), 6 attackers, 1s swap, 10s rejoin. Shadow 1.2 / 0.8333333. Sunny covers Clear. Party currently divides 18 by player count and Monte Carlo pools hits. Mega ally is scalar. Audit against measured rates separately from estimates.
- Only set:html is escaped JSON-LD. MDX is repository content. PUBLIC_UMAMI_WEBSITE_ID is the only example public ID, currently loaded without consent when configured. Existing CI pins full SHAs and sets permissions. Dependabot covers both ecosystems. Only /_astro is immutable. SW installation silently ignores failures, cache growth is unbounded, activation clears unrelated caches.

## Delivery order

1. Bound runtime caches, validate GM fields, preserve hash links, harden static scripts, normalize oversized assets, add attribution.
2. Compare model assumptions to published evidence, freeze numeric tests and synchronize analytical and discrete charge models.
3. Apply shared tokens, test theme and mobile ergonomics using existing components.
4. Reuse weekly plan, studio, planner, Max and ROI modules. Add missing routes and state handling.
5. Expand CI, SEO, consent and docs. Keep publishing separate from merging.

## Phase 1 · Bound offline caches and validate assets, clipboard and ingestion

Before: 463333 B JS gzip, 3445936 B sprites, 219 tests.

After: 463567 B JS gzip, 2690944 B sprites, 220 tests.

check 0, 8 Playwright scenarios passed. Verify Pages root function on preview, real device installation and WebView clipboard. Static fallback retains local preferences. No external assets required.

Changed files (including this report)

- docs/AUDIT_REPORT.md
- .github/workflows/data-refresh.yml
- apps/web/public/_headers
- apps/web/public/assets/go/icons/best-buddy.png
- apps/web/public/assets/go/icons/best-buddy.webp
- apps/web/public/copy-string.js
- apps/web/public/icon-192.png
- apps/web/public/icon-512.png
- apps/web/public/img-fallback.js
- apps/web/public/manifest.webmanifest
- apps/web/public/maskable.png
- apps/web/public/root-redirect.js
- apps/web/public/sprites/pm115.fMEGA.webp
- apps/web/public/sprites/pm121.fMEGA.webp
- apps/web/public/sprites/pm127.fMEGA.webp
- apps/web/public/sprites/pm130.fMEGA.webp
- apps/web/public/sprites/pm142.fMEGA.webp
- apps/web/public/sprites/pm149.fMEGA.webp
- apps/web/public/sprites/pm15.fMEGA.webp
- apps/web/public/sprites/pm150.fARMORED.webp
- apps/web/public/sprites/pm150.fMEGA_X.webp
- apps/web/public/sprites/pm150.fMEGA_Y.webp
- apps/web/public/sprites/pm18.fMEGA.webp
- apps/web/public/sprites/pm181.fMEGA.webp
- apps/web/public/sprites/pm208.fMEGA.webp
- apps/web/public/sprites/pm212.fMEGA.webp
- apps/web/public/sprites/pm214.fMEGA.webp
- apps/web/public/sprites/pm227.fMEGA.webp
- apps/web/public/sprites/pm229.fMEGA.webp
- apps/web/public/sprites/pm248.fMEGA.webp
- apps/web/public/sprites/pm254.fMEGA.webp
- apps/web/public/sprites/pm257.fMEGA.webp
- apps/web/public/sprites/pm26.fMEGA_X.webp
- apps/web/public/sprites/pm26.fMEGA_Y.webp
- apps/web/public/sprites/pm260.fMEGA.webp
- apps/web/public/sprites/pm282.fMEGA.webp
- apps/web/public/sprites/pm3.fMEGA.webp
- apps/web/public/sprites/pm302.fMEGA.webp
- apps/web/public/sprites/pm303.fMEGA.webp
- apps/web/public/sprites/pm306.fMEGA.webp
- apps/web/public/sprites/pm308.fMEGA.webp
- apps/web/public/sprites/pm310.fMEGA.webp
- apps/web/public/sprites/pm319.fMEGA.webp
- apps/web/public/sprites/pm323.fMEGA.webp
- apps/web/public/sprites/pm334.fMEGA.webp
- apps/web/public/sprites/pm354.fMEGA.webp
- apps/web/public/sprites/pm359.fMEGA.webp
- apps/web/public/sprites/pm362.fMEGA.webp
- apps/web/public/sprites/pm373.fMEGA.webp
- apps/web/public/sprites/pm376.fMEGA.webp
- apps/web/public/sprites/pm380.fMEGA.webp
- apps/web/public/sprites/pm381.fMEGA.webp
- apps/web/public/sprites/pm384.fMEGA.webp
- apps/web/public/sprites/pm398.fMEGA.webp
- apps/web/public/sprites/pm428.fMEGA.webp
- apps/web/public/sprites/pm445.fMEGA.webp
- apps/web/public/sprites/pm448.fMEGA.webp
- apps/web/public/sprites/pm460.fMEGA.webp
- apps/web/public/sprites/pm475.fMEGA.webp
- apps/web/public/sprites/pm531.fMEGA.webp
- apps/web/public/sprites/pm6.fMEGA_X.webp
- apps/web/public/sprites/pm6.fMEGA_Y.webp
- apps/web/public/sprites/pm609.fMEGA.webp
- apps/web/public/sprites/pm65.fMEGA.webp
- apps/web/public/sprites/pm652.fMEGA.webp
- apps/web/public/sprites/pm655.fMEGA.webp
- apps/web/public/sprites/pm658.fMEGA.webp
- apps/web/public/sprites/pm687.fMEGA.webp
- apps/web/public/sprites/pm71.fMEGA.webp
- apps/web/public/sprites/pm719.fMEGA.webp
- apps/web/public/sprites/pm80.fMEGA.webp
- apps/web/public/sprites/pm870.fMEGA.webp
- apps/web/public/sprites/pm9.fMEGA.webp
- apps/web/public/sprites/pm94.fMEGA.webp
- apps/web/public/sw.js
- apps/web/src/layouts/BaseLayout.astro
- functions/index.js
- package.json
- packages/data/scripts/build-data.mjs
- packages/data/scripts/data-sources.mjs
- packages/data/scripts/data-sources.test.mjs
- packages/i18n/src/strings.en.ts
- packages/i18n/src/strings.pt.ts
- packages/ui/src/icons/GameIcons.tsx
- pnpm-lock.yaml
- scripts/optimize-assets.mjs

## Phase 2 · Align Party Power thresholds and add golden battle scenarios

Before: 463567 B JS gzip, 2690944 B sprites, 220 tests.

After: 464133 B JS gzip, 2690944 B sprites, 241 tests.

check 0 after limiting test concurrency. Super Mega levels are scenario inputs. Eligibility, variable shield counts and heterogeneous Party cadence still require field calibration. Standard relobby remains six slots. Max Guard is an optional fighter input.

Changed files (including this report)

- docs/AUDIT_REPORT.md
- .github/workflows/ci.yml
- .github/workflows/data-refresh.yml
- apps/web/src/golden-copy.test.ts
- apps/web/src/state/defaultConfig.ts
- apps/web/src/state/persistence.ts
- docs/dps-model.md
- packages/engine/src/battleModel.ts
- packages/engine/src/golden.test.ts
- packages/engine/src/maxFight.test.ts
- packages/engine/src/maxFight.ts
- packages/engine/src/monteCarlo.ts
- packages/engine/src/raidBattle.ts
- packages/engine/src/raidTiers.ts
- packages/engine/src/rankings.ts
- packages/engine/src/types.ts
- packages/i18n/src/method.ts
- packages/i18n/src/raidV2/strings.en.ts
- packages/i18n/src/raidV2/strings.pt.ts
- vitest.config.ts

## Phase 3 · Add tactical tokens, compact field filters and a modal settings drawer

Before: 464133 B JS gzip, 2690944 B sprites, 241 tests.

After: 464585 B JS gzip, 2690944 B sprites, 241 tests.

check 0 and 8 browser scenarios passed. Physical outdoor contrast, every inline touch target and device-specific WebViews remain unverified. Eight custom SVG assets included.

Changed files (including this report)

- docs/AUDIT_REPORT.md
- DESIGN.md
- apps/web/public/assets/go/icons/candy-xl.svg
- apps/web/public/assets/go/icons/dynamax.svg
- apps/web/public/assets/go/icons/gigantamax.svg
- apps/web/public/assets/go/icons/max-particles.svg
- apps/web/public/assets/go/icons/party-power.svg
- apps/web/public/assets/go/icons/primal.svg
- apps/web/public/assets/go/icons/rare-candy-xl.svg
- apps/web/public/assets/go/icons/super-mega.svg
- apps/web/public/theme-init.js
- apps/web/src/components/raid/AppHeader.tsx
- apps/web/src/components/raid/AssumptionsDrawer.tsx
- apps/web/src/components/raid/FieldFilters.tsx
- apps/web/src/components/raid/RaidApp.tsx
- apps/web/src/components/raid/TopCountersPanel.tsx
- apps/web/src/layouts/BaseLayout.astro
- apps/web/src/state/topCountersPrefs.ts
- packages/ui/src/styles/glass.css

## Phase 4 · Connect weekly plans, boss cards, search, Box and investment tools

Before: 464585 B JS gzip, 2690944 B sprites, 241 tests.

After: 469773 B JS gzip, 2690944 B sprites, 241 tests.

check 0 and 8 Playwright scenarios. 3553 pages, 20 generated OG files. Dated snapshot, not live availability. Search maps type and move matches to dex entries. ROI uses name matches against benchmark coverage. Offline cache covers static weekly information, not interactive tools. Review game-specific shield advice and field test sharing before release.

Changed files (including this report)

- docs/AUDIT_REPORT.md
- apps/web/public/_headers
- apps/web/public/copy-string.js
- apps/web/public/field.js
- apps/web/public/pwa-register.js
- apps/web/public/sw.js
- apps/web/src/components/EventsPage.astro
- apps/web/src/components/HubHome.astro
- apps/web/src/components/PortalHeader.astro
- apps/web/src/components/max/MaxLabPage.astro
- apps/web/src/components/raid/AppHeader.tsx
- apps/web/src/components/raid/RaidApp.tsx
- apps/web/src/components/raid/TopCountersPanel.tsx
- apps/web/src/components/raid/team/BoxUtilityBar.tsx
- apps/web/src/components/raid/topCounters/CounterRow.tsx
- apps/web/src/components/tools/InvestmentRoiPanel.tsx
- apps/web/src/components/weekly/WeeklyCardStudio.tsx
- apps/web/src/components/weekly/studioBosses.ts
- apps/web/src/layouts/BaseLayout.astro
- apps/web/src/pages/en/boss/[slug].astro
- apps/web/src/pages/en/week.astro
- apps/web/src/pages/og/[key].png.ts
- apps/web/src/pages/pt/boss/[slug].astro
- apps/web/src/pages/pt/semana.astro
- apps/web/src/pages/search.json.ts
- packages/i18n/src/field.en.ts
- packages/i18n/src/field.pt.ts
- packages/i18n/src/strings.en.ts
- packages/i18n/src/strings.pt.ts

## Field verification and outstanding scope

- Phase 5 review also added configurable rejoin and one-slot Mega timelines, Crowned Shield's Guard control, a RaidLab-only card signature and corrected the mobile navigation and Escape key after browser testing.
- 61 Mega sprites now total 188912 B, maximum 4544 B. The overall sprite budget passed. Historical unreleased forms continue to use fallbacks. Static route payload and hydrated worker bytes are different measurements. The catalogue and worker chunks are still larger than 50 KiB. No claim of meeting a 50 KiB cold-load budget.
- The stats and campaign consent loader passed five isolated mock cases (undecided, declined, statistics only, campaigns only, both). The root function passed three local language and query cases. No live analytics, tracking cookies, production deployment, physical devices, Cloudflare routing or scheduled failure notifications were exercised. Test provider behavior and legal requirements separately before enabling public IDs.
- The weekly plan reads the reviewed snapshot, not the editorial draft. It cannot guarantee live availability. Search resolves type and move matches to Pokédex entries, not a separate type ranking. Budget is a species filter. Box ownership does not resimulate stored IVs. Calendar matching in ROI uses named events, so unannounced rotations are excluded.
- The Max planner uses a fixed meter-per-hit scenario and Fast Attacks during normal turns. No charged rotation, detailed switch window or live enrage simulation. Guard is user-selected. The Mega ally scalar is an assumed uptime, without a full field-versus-bench timeline. The Super Mega curve is a scenario assumption, not a claim about every move. Review [official Mega guidance](https://pokemongo.com/news/more-mega-updates-2026) before publishing it as a game rule.
- Other release checks: validate new targets in sunlight and iOS WebViews, verify preview install and consent behavior, confirm snapshot dates and visual shield notes. Google Analytics, Meta and Umami are the supported optional providers. No external tracking IDs are supplied.

## Phase 5 · Gate releases with Astro, mobile tests, privacy controls and measurement

Before: 469773 B JS gzip, 2690944 B sprites, 241 tests.

After: 470371 B JS gzip, 2690944 B sprites, 243 tests.

Final local check 0 including assets, Astro Check (0 errors, 0 warnings, 4 hints), architecture, TypeScript, oxlint, Prettier, 243 passing tests, 96.70% lines, CSP and 3553 pages. Offline ETL dry run 0 (1 release flag inferred). Playwright exit 0 with 12 scenarios including offline week, clipboard failure, bilingual mobile navigation and axe. Local Lighthouse /pt/semana/ 100 performance, 100 accessibility, 100 SEO. Advisory threshold 95. Final HTML / inline data gzip bytes: PT raids 3737 / 111, EN raids 3673 / 106, PT Regidrago 8247 / 165, EN Regidrago 8145 / 164, PT week 11095 / 355, EN week 10930 / 349. Lazy search 35920 B. Workers 85864 and 85386 B. See outstanding scope above.

Changed files (including this report)

- docs/AUDIT_REPORT.md
- .env.example
- .github/workflows/ci.yml
- .github/workflows/data-refresh.yml
- .github/workflows/events-refresh.yml
- .github/workflows/weekly-digest.yml
- .gitignore
- .prettierignore
- AGENTS.md
- CHANGELOG.md
- DESIGN.md
- PRODUCT.md
- README.md
- README.pt-BR.md
- apps/web/astro.config.mjs
- apps/web/package.json
- apps/web/public/_headers
- apps/web/public/consent.js
- apps/web/public/field.js
- apps/web/public/sw.js
- apps/web/src/components/EventsPage.astro
- apps/web/src/components/GuidesPage.astro
- apps/web/src/components/max/MaxLabPage.astro
- apps/web/src/components/max/MaxPlanner.tsx
- apps/web/src/components/raid/AppHeader.tsx
- apps/web/src/components/raid/AssumptionsDrawer.tsx
- apps/web/src/components/raid/FieldFilters.tsx
- apps/web/src/components/raid/RaidApp.tsx
- apps/web/src/components/raid/TopCountersPanel.tsx
- apps/web/src/components/raid/lobby/LobbyPlannerPanel.tsx
- apps/web/src/components/raid/topCounters/useTopCountersWorker.ts
- apps/web/src/components/weekly/WeeklyCardStudio.tsx
- apps/web/src/components/weekly/cardImageLoader.ts
- apps/web/src/components/weekly/tacticalCardCanvas.ts
- apps/web/src/layouts/BaseLayout.astro
- apps/web/src/pages/en/privacy.astro
- apps/web/src/pages/pt/privacidade.astro
- apps/web/src/state/defaultConfig.ts
- apps/web/src/state/persistence.ts
- docs/PROGRESS.md
- docs/dps-model.md
- docs/maintaining.md
- e2e/field.spec.ts
- package.json
- packages/data/scripts/data-sources.mjs
- packages/engine/src/battleModel.ts
- packages/engine/src/bossScenarios.ts
- packages/engine/src/calibration.test.ts
- packages/engine/src/monteCarlo.ts
- packages/engine/src/raidBattle.ts
- packages/engine/src/rankings.ts
- packages/engine/src/types.ts
- packages/i18n/src/field.en.ts
- packages/i18n/src/field.pt.ts
- packages/i18n/src/method.ts
- packages/i18n/src/translations.test.ts
- pnpm-lock.yaml
- scripts/check-assets.mjs
- scripts/lighthouse.mjs

## CI follow-up

The first Linux PR check timed out in the studio selector after 5215 ms. The selector now calls the pass classifier directly instead of ranking the full catalogue for each boss. The selector test retains its five-second timeout. It ran in 4 ms locally without coverage. Only the two tests performing full rankings use the same 15-second budget as the weekly plan. The phase 5 JS measurement above precedes this follow-up. Assets and test counts are unchanged.

- apps/web/src/components/weekly/studioBosses.ts
- apps/web/src/components/weekly/studioBosses.test.ts
- packages/engine/src/topCounterInputs.test.ts
- docs/AUDIT_REPORT.md

The Linux push job also exposed a 5321 ms calibration test containing three independent full-catalogue rankings. The PR job passed that same test. Split the three bosses into separate tests with all thresholds and assertions retained. The studio optimization left the local JS gzip total unchanged at 470371 B. The split raises the test count from 243 to 245 without changing the engine.

- packages/engine/src/calibration.test.ts
- README.md
- README.pt-BR.md
- docs/AUDIT_REPORT.md
