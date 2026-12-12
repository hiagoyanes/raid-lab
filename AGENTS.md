# Raid Lab

Reply to Hiago in Brazilian Portuguese. Use English in code, comments, docs and commit messages. See [project scope and architecture](docs/PROJECT.md), [decisions](docs/DECISIONS.md) and [current status](docs/PROGRESS.md) for the task at hand.

- Check Git status and inspect lifecycle scripts before execution. Preserve pre-existing edits. Use feature branches and PRs. Get human approval before changing scope, adding dependencies, running destructive migrations, rewriting shared history, incurring external costs, pushing or deploying. Never push directly to main or touch production during local work.
- Keep game math pure in `packages/engine/src/`. Cite the Game Master key or mark community measurements. Update `docs/dps-model.md` and `packages/i18n/src/method.ts` when changing formulas. Keep modules cohesive, use strict types and validate URLs, browser storage, CSVs and images at their boundaries.
- Regenerate data and snapshots through the scripts. Validate before writing, replace files atomically and give network requests explicit timeouts. Keep secrets and personal exports out of code, bundles, fixtures, logs and handoffs.
- Keep UI strings in both dictionaries in `packages/i18n/src/`, using official Pokémon GO terminology in pt-BR. Follow [the design system](DESIGN.md) (`Pokémon GO Tactical`) and preserve `BrandPokeballIcon`. Use `InfoTip` for field help, tabular digits for metrics, and two-step confirmation for destructive clears. Check keyboard focus, reduced motion and 320px layout.
- Reproduce bugs before editing and add a regression test. After two unsuccessful edits without new evidence, instrument or isolate. After three unsuccessful cycles, revert only your failed edits and report the evidence.
- Install with `pnpm install --frozen-lockfile`. Run `pnpm run check` on final code and `pnpm run test:e2e` for UI or route changes. Run `node packages/data/scripts/build-data.mjs --offline --dry-run` for ETL changes. Report exit codes and unverified checks. Pin game-math assertions to independent sources. Update [current status](docs/PROGRESS.md) at milestones.

- Run the 375px field scenarios and Lighthouse after building. Never enable third-party tracking in tests or commit analytics IDs.
