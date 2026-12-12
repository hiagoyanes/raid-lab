# Tactical branch operations

Use the public IDs from .env.example only after privacy review. GA4 and Umami use the statistics preference. Meta uses a separate campaign preference. Leave IDs empty for an entirely local build. Review generated dist/_headers and test consent and revocation on preview. The root Pages Function belongs in the repository root functions directory. Lighthouse reports the weekly PT page only.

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
- **Weekly Digest Draft (`.github/workflows/weekly-digest.yml`):** Mondays at `11:45 UTC` or on manual dispatch, generates `docs/weekly-digest.md` from the validated snapshot on `main` and opens or updates the draft PR from `automation/weekly-digest`. The calendar window covers the run's UTC date and the following six dates. Each event shows its source's local or UTC clock. The snapshot must be less than 48 hours old. If it is stale, approve the event snapshot refresh and dispatch the digest again. Confirm dates and availability against the linked events before approving the draft. The workflow commits only the Markdown draft and has no mailing step.

## Privacy-Preserving Analytics

- See the bilingual privacy routes. Only valid IDs produce a consent prompt. Statistics and campaign measurement default to off. Keep all IDs unset on previews, in CI and local development.
- Consent is stored in localStorage and keyed to the provider IDs. Changing the set of providers requires a new choice. Review provider settings, retention, third-party cookie controls and applicable law before enabling anything. Never put secrets in PUBLIC_ variables.
- **Incident Response (`D6.10`):** If a secret or token is ever accidentally committed or exposed in CI logs, revoke and rotate it immediately at the provider (`D6.01`) before cleaning Git history.
