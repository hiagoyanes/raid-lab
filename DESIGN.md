# RaidLab — Design System (`Pokémon GO Tactical`)

## Aesthetic Direction
**Pokémon GO Tactical** draws directly from Pokémon GO's native visual language (clean white cards, deep petrol-teal ink, segmented blue energy bars, magenta Mega pills, fused action + resource cost trays, thin-underline tabs) while upgrading contrast, data density, and Dark Mode for fast web decision-making under outdoor sunlight.

Heavy frosted-glass (`backdrop-blur`) cards are retired in favor of crisp, solid tactile surfaces with a single clear elevation cue (`1px` tinted hairline border + subtle ambient shadow). `BrandPokeballIcon` remains the brand mark.

## Color Tokens (WCAG 2.2 AA >= 4.5:1)

| Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `#F8FAFA` | `#0E1A1C` | Page background with subtle top teal ambient wash |
| Surface / Card | `#FFFFFF` | `#162629` | Primary cards, panels, tables (`.glass-panel`) |
| Inset / Tray | `#EAF2F0` | `#17262A` | Nested filter trays, cost trays, stat wells (`.glass-control`, `.go-tray`) |
| Border | `#E2ECEC` | `#233A3E` | Crisp `1px` structural dividers |
| Ink Primary | `#2C4A4D` | `#E8F3F4` | Headings, primary metrics, Pokémon names (never pure `#000`) |
| Ink Secondary | `#435E61` | `#96B1B4` | Secondary metadata, labels, table headers |
| GO Teal CTA | `#0E7C6B` → `#0B6A6E` | `#0E7C6B` → `#0B6A6E` | Primary actions, active tab underline, eDPS highlight (`#FFFFFF` ink, `5.15:1`) |
| GO Electric Blue | `#0369A1` / `#0284C7` | `#0EA5E9` / `#38BDF8` | Segmented charged-move energy bars, progress bars, focus rings |
| GO Magenta | `#BE185D` | `#DB2777` | Mega / Primal badges and evolution highlights (`#FFFFFF` ink, `6.1:1`) |
| Shadow Accent | `#6D28D9` | `#8B5CF6` | Shadow Pokémon indicators |

## Typography & Numeric Craft
- **Sans:** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (clean humanist sans echoing Pokémon GO's Lato with sharper web rendering).
- **Mono:** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`.
- **Tabular digits:** Every metric (`eDPS`, `DPS`, `TDO`, `TTW`, `CP`, `HP`, `%`, Stardust/Candy costs) MUST use `.tabular-nums`.
- **Heading balance:** `h1`, `h2`, `h3` use `text-wrap: balance`.

## Signature Components (`packages/ui`)
1. **`EnergyBarIndicator`**: Renders 1 (`100` energy), 2 (`50` energy), or 3 (`33` energy) skewed GO electric-blue bars next to any Charged Move.
2. **`CostTrayPill`**: Fuses a GO Teal action pill on the left with a soft `#EAF2F0` / `#17262A` resource tray on the right (inspired by Pokémon GO's `POWER UP | 13,000 Stardust + 15 Candy XL` control).
3. **Thin-Underline Tabs**: Compact `border-b-2 border-[#0E7C6B]` tabs for switching between Simulator, Top Counters, Lobby, Compare, Saved, Box, and Method without consuming vertical space.
4. **Proportional Performance Bar**: Subtle background/inline bar inside the active metric cell (`% of #1`) so players can scan drop-off in 1 second.

## Craft Floor & Bans
- **No eyebrow/kicker pill above `<h1>`:** Let the `<h1>` headline speak directly without decorative badge clutter above it.
- **No light mint CTA with white text:** Never use `#8CE2A0` with `#FFFFFF` text (fails WCAG contrast). Always use `.go-cta` (`#0E7C6B` → `#0B6A6E`).
- **No floating circular `X` button over content:** Navigation lives in the dedicated sticky header (`PortalHeader`), never obscuring cards or CTAs.
- **Declare elevation once:** Use a crisp `1px` border and a subtle grounding shadow; avoid stacked blur layers. Card radius is `14px–16px`; full pills (`9999px`) are reserved for small badges, chips, and compact CTAs.
- **Browser surface theming:** `::selection`, `caret-color`, `:focus-visible`, and scrollbars are themed to GO Teal / Electric Blue.
- **Accessibility & 320px:** Every interactive target is `≥ 44×44px`, keyboard-focusable, respects `prefers-reduced-motion`, and reflows cleanly at `320px`.

## Field controls

Keep weather, level and Party Power visible while scrolling. Advanced settings use a modal sheet with a 20px radius. Keep the verdict near the first interaction. Use text and symbols alongside color for party changes, rank and ownership.
