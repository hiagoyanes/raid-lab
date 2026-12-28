# Maintaining Raid Lab

Operational runbook for deploying, refreshing game data, monitoring cookieless analytics, and maintaining repository hygiene. Developer setup and scripts live in [README.md](../README.md) and [AGENTS.md](../AGENTS.md).

## Deployment & Rollback (Cloudflare Pages)

- **Host:** Cloudflare Pages (`https://raid-lab.pages.dev/`), connected to `hiagoyanes/raid-lab`.
- **Build configuration:**
  - **Build command:** `pnpm run build`
  - **Build output directory:** `apps/web/dist`
  - **Node.js version:** pinned in `.node-version` (`22`)
- **HTTP Security Headers:** Served automatically by Cloudflare Pages from `apps/web/public/_headers` (`Content-Security-Policy` with `script-src 'self' https://cloud.umami.is` + 4 verified Astro island script hashes, `img-src 'self' data: https://play.pokemonshowdown.com https://raw.githubusercontent.com https://cdn.leekduck.com https://leekduck.com`, `worker-src 'self'`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`).
- **Legacy Link Compatibility:** `Raid-Lab-GO/raid-lab-go.github.io` retains tag `v1.0.0` and redirects legacy `/#s=...` simulation links cleanly; on the Astro site, `/` runs `/root-redirect.js` to route `/#s=...` directly to `/<locale>/raids#s=...`.
- **Rollback Criteria & Procedure (`D7.05`):** Abort or roll back a deployment immediately if post-deploy smoke checks fail on `/pt/`, `/pt/raids`, `/pt/dex/rayquaza_mega/`, or `/pt/tools`, or if CSP/Worker errors appear in the browser console. Because Raid Lab is 100% static through Phase 4 (zero server database migrations), rollback is instant via Cloudflare Pages **Deployments -> Rollback to previous deployment** or reverting the commit on `main`.
- **Cost & FinOps (`D7.06`):** Cloudflare Pages Free includes unlimited static bandwidth (`$0/month` runtime cost; zero paid runtime APIs or LLM calls).

## CI & Scheduled Automation

- **CI (`.github/workflows/ci.yml`):** Runs with read-only `contents: read` permissions and SHA-pinned GitHub Actions on every push to `main` and every pull request: `pnpm install --frozen-lockfile` -> `pnpm run check` (architecture fitness checks, `tsc --noEmit`, `oxlint`, Prettier, Vitest `>= 95%` line coverage, Astro build + CSP gate) -> `pnpm run test:e2e` (Playwright Chromium + `@axe-core/playwright` WCAG 2.2 AA auditing).
- **Dependabot (`.github/dependabot.yml`):** Opens grouped weekly `pnpm` and GitHub Actions SHA updates.
- **Daily Game Data Refresh (`.github/workflows/data-refresh.yml`):** Every day at `09:00 UTC`, runs `pnpm run data`, verifies the result with `pnpm run check`, and opens/updates PR `automation/game-data` when `pokemon.json`, `moves.json`, `moves-pt.json`, or `packages/data/snapshots/` changed. Requires **Settings -> Actions -> General -> Allow GitHub Actions to create and approve pull requests** enabled on GitHub.
- **Event Schedule Refresh (`.github/workflows/events-refresh.yml`):** Daily at `09:25 UTC`, validates the upstream event and raid feeds and proposes a snapshot update from `automation/event-snapshot`.
- **Weekly Digest Draft (`.github/workflows/weekly-digest.yml`):** Mondays at `11:45 UTC` or on manual dispatch, fetches and validates a fresh ScrapedDuck snapshot in the workspace, generates `docs/weekly-digest.md`, restores the committed `packages/data/snapshots/live-events.json`, and opens or updates the draft PR from `automation/weekly-digest`. The calendar window covers the run's UTC date and the following six dates. Each event shows its source's local or UTC clock (or both on mixed-clock events). `scripts/build-weekly-digest.mjs` keeps its 48-hour snapshot freshness check for local runs. Confirm dates and availability against the linked events before approving the draft. The workflow commits only the Markdown draft and has no mailing step.

## Privacy-Preserving Analytics

- **Provider:** [Umami Cloud](https://umami.is/) — cookieless, aggregate pageview metrics only (see `/pt/privacidade` and `/en/privacy`). No cookies, no IP retention, no personal profiles, and zero Poke Genie CSV or screenshot uploads.
- **Configuration:** `apps/web/src/layouts/BaseLayout.astro` injects the Umami script only when `PUBLIC_UMAMI_WEBSITE_ID` is defined at build time (configured as a Cloudflare Pages environment variable; omitted in local dev and CI so test runs send nothing). `data-domains` restricts reporting to `raid-lab.pages.dev` and `raid-lab-go.github.io`.
- **Incident Response (`D6.10`):** If a secret or token is ever accidentally committed or exposed in CI logs, revoke and rotate it immediately at the provider (`D6.01`) before cleaning Git history.

## Daily schedule publication

The scheduled job updates a review PR. A successful run alone does not change the public HTML. The raid list expires 48 hours after the last successful fetch. Max Lab uses the event feed for dates and measured profiles for damage estimates.

After release approval, enable automatic publication in this order.

1. In the Cloudflare Pages production environment set `REFRESH_EVENTS=1`. The root build command fetches and validates both feeds on `main` before Astro runs. Other branches and local builds use the committed snapshot.
2. Create a [Pages deploy hook](https://developers.cloudflare.com/pages/configuration/deploy-hooks/) for `main` and store its URL as the GitHub Actions repository secret `PAGES_DEPLOY_HOOK`. Never put the URL in a public variable. The daily job requests one rebuild after validation. No automatic merge is involved.
3. Check the Pages deployment result separately from the hook response. Compare the timestamp on both localized home pages with the run time. Invalid feeds stop the build, leaving the previous deployment in place. Remove the hook secret and unset the flag to restore reviewed releases.

Keep reviewing the snapshot PR for offline builds and the weekly digest. The Game Master update remains a separate review.

## Google Search

Use a URL-prefix property for `https://raid-lab.pages.dev/` in Search Console. For HTML tag verification, set `PUBLIC_GOOGLE_SITE_VERIFICATION` to the tag's content value before building. Keep it in place after verification. Submit [the sitemap index](https://raid-lab.pages.dev/sitemap-index.xml) and inspect the root, both localized home pages and a sample Pokédex detail. Check the rendered HTML, selected canonical and crawl status before requesting indexing. Monitor branded queries, indexing errors and mobile Core Web Vitals after release. The root preserves simulation links and locale routing. Only localized canonical pages belong in the sitemap.
