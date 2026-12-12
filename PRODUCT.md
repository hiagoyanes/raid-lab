# RaidLab — Product Definition

## Mission
RaidLab is a fast, bilingual (`pt-BR` / `en`), zero-login Pokémon GO tactical workbench built for players who need accurate Raid, Max Battle, and investment decisions in seconds — both outdoors on mobile before a lobby starts and on desktop when planning teams.

## Core Surfaces (Distinct Jobs)
1. **Tactical Hub (`/` — Boletim Tático Semanal)**
   - **Job:** Answer *"What is live right now, is it worth a Raid Pass, which Mega should I evolve for Candy XL, and what search string do I paste into Pokémon GO?"* in under 30 seconds.
   - **Structure:** 30-second tactical brief strip → live Raid rotation cards with Pass Verdicts → quick tool directory.
2. **Raid Simulator & Top Counters (`/raids`)**
   - **Job:** Compare counters, movesets, energy bars, Party Power, weather, and boss matchups with transparent, calibrated eDPS/DPS/TDO/TTW math.
   - **Structure:** Compact sticky thin-underline tab bar (`Simulator`, `Top Counters`, `Lobby`, `Compare`, `Saved`, `Box`, `Method`) → scrollable horizontal filter chips → scannable counter rows with proportional performance bars and segmented energy bars.
3. **Pokédex, Tools & Guides (`/pokedex`, `/tools`, `/guides`, `/events`)**
   - **Job:** Deep lookup, ROI investment planning, PvP IV spreads, Max Battle team building, and event breakdowns — connected via the floating Quick Pokédex modal (`PokemonQuickDexModal`) so players never lose their current simulation context.

## Non-Negotiable Principles
- **Zero login, zero backend:** 100% static Astro + React Islands on Cloudflare Pages; all saved teams and box imports stay in browser storage.
- **Sunlight-first ergonomics:** High-contrast surfaces (`>= 4.5:1` WCAG 2.2 AA), tabular digits (`tabular-nums`), and zero-scroll above-the-fold verdicts on mobile.
- **Official Pokémon GO terminology:** Faithful `pt-BR` and `en` in-game strings (`Reide`, `Ataque Ágil`, `Ataque Carregado`, `Poeira Estelar`, `Doce GG`, `MT de Elite`, `PC`, `PS`, `Sombroso`, `Purificado`).
- **Transparent math:** Pure TypeScript engine in `packages/engine/src/`, calibrated against community benchmarks (GO Hub / Pokebattler).

## Field planning

Use /pt/semana/ or /en/week/ for a dated rotation and boss-specific sharing. Keep the free web experience independent of consent. Saved teams and portable backups remain user-controlled. Budget and Box rankings filter species, not individual IV performance.
