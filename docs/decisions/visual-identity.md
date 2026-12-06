# Visual identity

## Logo exploration discarded & `BrandPokeballIcon` retained (2026-11-28, updated 2026-11-29)

**Decision:** generic abstract logo explorations (gauge, flask, hexagon, crystal mascot, and geometric emblem replacements) were explicitly rejected by Hiago on 2026-11-28 and 2026-11-29 (*"reverta a etapa 3, nao quero um logo generico e mantenha a pokebola"*). Raid Lab retains `BrandPokeballIcon` (`@raid-lab/ui`) and `apps/web/public/favicon.svg` in its header and browser icon (`ADR-006`).

**How to apply:** keep `BrandPokeballIcon` across `AppHeader.tsx` and `PortalHeader.astro`; do not replace it with generic geometric logos unless Hiago explicitly requests a new direction. Follow [DESIGN.md](../../DESIGN.md) (`GO-Tactile Clean`, `ADR-010`) for all surface, color, and component tokens: Light `#F3F7F6` / `#FFFFFF` (`#1A3538` ink), Dark `#0B1315` / `#111C1F` (`#E8F3F4` ink), GO Teal `#0E7C6B`, Electric Blue `#0369A1`, Mega Magenta `#BE185D`, wordmark in `Plus Jakarta Sans` 800, numeric metrics in `JetBrains Mono` with `tabular-nums`.

## Character & trademark boundaries

**Superseded note (2026-11-29):** an earlier 2026-11-28 note proposed replacing the Poké Ball header icon; Hiago superseded that note on 2026-11-29 by keeping `BrandPokeballIcon` for this non-commercial fan study project while keeping Pokémon character mascots (such as Porygon) and official Niantic/Nintendo wordmarks out of Raid Lab's own identity and maintaining the non-affiliation disclaimer in the footer and README.
