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
