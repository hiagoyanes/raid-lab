# DPS model

All of this lives in `packages/engine/src/` (the battle model itself is `battleModel.ts`). `calculateRaidBattle(config)` simulates one attacker against one boss, `rankAttackerMovesets` runs the same model for every moveset of one attacker, and `rankTopCounters` runs it over every Pokémon in `packages/data/src/pokemon.json`. The tests in `packages/engine/src/*.test.ts` pin the parts below that have a known right answer. The in-app "How we calculate" tab (`packages/i18n/src/method.ts`) explains the same thing for players; keep the two in sync.

## Stats

- **CP multiplier (CPM):** the official table in half-level steps from `1` to `51` for standard Pokémon (Best Buddy) and `51.5` to `53` (`MAX_MEGA_LEVEL = 53`, CPM `0.8553`) for Mega Level 4 Pokémon. Whole levels come from the game master (`PLAYER_LEVEL_SETTINGS`); half levels use the game's rule `sqrt((a² + b²) / 2)`. `getCPM` snaps to the nearest half level and clamps to `1..53` (the UI clamps non-Mega attackers to `<= 51`).
- **Attacker:** `atk = (base + IV) × CPM`, same for def; HP is `floor((base sta + IV) × CPM)`.
- **Shadow attacker:** atk × 1.2, def × 0.8333333 (`BATTLE_SETTINGS.shadowPokemon*`).
- **Boss:** base stats + 15 IVs, times the tier's boss CPM. A shadow boss gets atk × 1.2, and on Tier 3+ Shadow Raids models the community-measured **Shadow Raid Enrage** phase between 60% and 15% HP (`1.8×` ATK, `3×` DEF) by default (unsubdued, Pokébattler standard) unless `bossShadowSubdued` (8 Purified Gems) is enabled.

### Raid tiers (`RAID_TIERS`)

Boss HP, CPM and timers are server-side, not in the game master. These are community-measured values.

| Tier | HP | CPM | Timer |
| --- | --- | --- | --- |
| 1 | 600 | 0.5974 | 180 s |
| 3 | 3,600 | 0.73 | 180 s |
| 4 (Mega) | 9,000 | 0.79 | 300 s |
| 5 | 15,000 | 0.79 | 300 s |
| 6 (Mega Legendary / Primal) | 22,500 | 0.79 | 300 s |
| 7 (Super Mega) | 25,000 (unconfirmed) | 0.79 | 300 s |
| Custom | chosen | 0.79 | 300 s |

## Damage per hit

```
damage = floor(0.5 × power × attackerAtk / defenderDef × multiplier) + 1
```

`multiplier` is the product of:

| Factor | Value |
| --- | --- |
| STAB | 1.2 when the move type matches one of the attacker's types |
| Type effectiveness | 1.6 / 0.625 / 0.390625 per defending type, multiplied for dual types |
| Weather | 1.2 when the selected weather boosts the move's type (from `WEATHER_AFFINITY_*`); applies to the boss's moves too |
| Mega boost | 1.3 for moves of the Mega's types, 1.1 for any other move. In Pokémon GO, a Mega or Primal **never boosts itself** — it only boosts **other trainers** in the lobby. Therefore, an attacker receives a Mega boost strictly from the ally Mega switch (`megaAllyBoost`: off, 1.1 or 1.3). Primal Kyogre, Primal Groudon and Mega Rayquaza use their fixed type sets from `PRIMAL_EVO_SETTINGS`. |
| Friendship | 1.03 / 1.05 / 1.07 / 1.10 / 1.12 (`FRIENDSHIP_LEVEL_1..5`, Forever Friends is 1.12) |
| Behemoth Blade (adventure effect) | atk × 1.1. Behemoth Bash gives def × 1.1 instead. |

Party Power (`config.partyPower`: 1 = off, 2 = duo, 3 = trio, 4 = quad) models the community-measured 18-fast-move party charge rule (`18 / partySize` fast attacks per trainer to double the next charged move). Fast 0.5s moves and 1-bar charged nukes gain a higher boosted share, automatically surfacing moveset inversions compared to solo play.

## Battle constants (`BATTLE`)

From the game master's `BATTLE_SETTINGS` unless noted:

| Constant | Value | Source |
| --- | --- | --- |
| Energy per HP lost | 0.5 | `energyDeltaPerHealthLost` |
| Dodge damage multiplier | 0.25 | `dodgeDamageReductionPercent` 0.75 |
| Dodge time | 0.5 s | `dodgeDurationMs` |
| Swap after a faint | 1 s | `swapDurationMs` |
| Boss delay between moves | 2.0 s average | `enemyAttackInterval` 1.5 s plus a random 0–1 s (community) |
| Boss charged-move chance | 50% | community model; bosses have spare energy all raid |
| Relobby | 10 s every 6 faints | community estimate |

## DPS, TDO and time to win

- **Boss pressure (`bossPressure`):** the boss alternates fast and charged moves at random (50/50), each followed by the 2-second delay, applying **Boss STAB (1.2×)** and weather (1.2×). Boss DPS = expected damage / expected interval. With dodging on, its charged damage is × 0.25.
- **Calibrated DPS & `eDPS` (`evaluate`):** starts from steady-state energy rates (`attackerRates`), applies Party Power's fast-attack charge rate (`computePartyPowerMultiplier`), then deducts expected **death energy loss** (`0.5 × CE` unspent on faint, or 0 charged casts if total lifetime energy `< CE`) and average cancelled in-flight move animations (`0.5 × avgHitWin`) without double-penalizing 1-bar moves, to compute `TDO` and `DPS = TDO / TTF`. **Effective DPS (`eDPS`)** embeds the average swap/relobby downtime per life (`2.5s = (5×1s + 10s)/6`): `eDPS = TDO / (TTF + 2.5s)`. For unsubdued Shadow Raid Bosses (Tier 3+), `evaluate` combines the 55% normal HP phase and the 45% enraged phase (60%–15% HP, `1.8×` ATK, `3×` DEF) via exact HP-share harmonic means.
- **Seeded Monte Carlo (`monteCarlo.ts`):** runs 200 discrete millisecond-event simulations in a Web Worker using a deterministic `mulberry32` PRNG seeded via FNV-1a hash of the scenario. Models heterogeneous 6-Pokémon teams, real boss energy AI, `damageWindowStart` faint cutoffs, 18-fast-move Party Power, relobbies, Shadow Raid Enrage (`60% → 15%` HP, +80% ATK, 3× DEF until 15% HP or 8 Purified Gems), and Super Mega shields, reporting win probability, P10/P50/P90 remaining time, and Estimator.
- **Dodge time:** each boss charged move dodged costs 0.5 s, so `1 − A` = boss charged moves per second × 0.5.
- **Time to faint** = attacker HP / boss DPS. **TDO** = DPS × time to faint.
- **Solo time (`soloTimeline`):** Pokémon used = `ceil(bossHP / TDO)`, faints = that − 1. Time = bossHP / DPS + 1 s per faint, except every 6th faint costs a 10-second relobby instead.
- **Trainers (`trainersNeeded`):** the smallest group of identical trainers where each one's share (bossHP / n) plus their own swaps fits in the tier's timer.
- **Cycle breakdown:** the results panel still shows a whole cycle (`ceil(chargedEnergy / fastEnergy)` fast moves + one charged move) for readability; it isn't used for DPS.

## Rankings

- **Top counters** use 15/15/15 IVs at the chosen level and sort by DPS, TDO or ER = `(DPS³ × TDO)^¼`.
- **Boss moves:** rankings use the boss moves picked in the Simulator.
- **Boss moveset range** (`bossMovesetScenarios`, Simulator time bar): solo time with relobbies for every boss moveset, reported as best case, average and worst case. Boss movesets leave out Elite TM moves (`getBossMovesets`).
- **Filters:** Mega/Primal on or off, "only 1 Mega" (keeps the best one, since a raid can only have one active), legacy/Elite TM moves on or off (from the `elite` field in `pokemon.json`), shadows, unreleased.
- Hidden Power is skipped in top counters when the Pokémon has another fast move, because its type depends on IVs.

## Known gaps

- **Boss HP, CPM and timers** are community values; Elite, Shadow, Max/Dynamax and special event bosses with other values are only covered through the custom HP field. In the calibrated analytical model (`battleModel.ts`), boss charged-attack frequency is gated by boss energy cost (`bossCharged.energy`) and incoming player DPS (capped at 50% once charged), attacker lifetimes exclude lethal-hit overkill energy and deduct average cancelled in-flight move animations (`0.5 × avgHitWin`) plus death energy loss (`0.5 × CE`) under exact time and energy conservation, unsubdued Tier 3+ Shadow Bosses blend the 55% normal and 45% enraged (`60% → 15%` HP) phases, and Top Counters (`rankings.ts`) averages across all non-elite, non-Plus boss movesets. In the discrete Monte Carlo simulator (`monteCarlo.ts`), Super Mega shields halve incoming damage until broken and follow the official rule: only an active Mega/Primal Charged Attack can break a shield, capped at one shield per trainer. Remaining-time quantiles (`P10`/`P50`/`P90`) are computed strictly over winning runs (and zeroed when `wins === 0`).
- **Party Power** is an average; the real meter fills from the party's attacks.
- **The boss's 50% charged-move chance** and the 10-second relobby are community models, not game data.
- **Energy cap:** the steady-state model spends energy as it comes in, so it never banks energy past 100. The one case where the cap matters, damage taken alone filling the bar faster than charged moves can be thrown, is handled in `attackerRates` by discarding the surplus. Real fights can still overflow for a moment while a charged move animates; that loss isn't modeled.
- **No fight start delay, latency or animation time** beyond the move's own duration. Moves have `damageWindowStart` and `damageWindowEnd` in `moves.json`, but nothing uses them yet.
- **No Max moves** (`VN_BM_*`) in Raid Battles, and Hidden Power uses the Normal-type entry's numbers for every type. Mega Evolution signature Plus moves (`VM_MOVE_TEMP_EVOLUTION_MEGA_*`) are ingested from the Game Master for Mega attackers and excluded from raid boss movesets.


## Max Lab

Max Lab estimates damage in a single Max phase. It applies the same per-hit damage formula to the attacker at the selected level with 15 Attack IV and the boss at 15 Defense IV with its measured effective defense CPM. The estimate models one active Pokémon at a time. It includes STAB and type effectiveness. A Dynamax Pokémon derives the Max Attack type from its Fast Attack; a Gigantamax Pokémon uses its fixed signature type.

The community-measured power for levels 1/2/3 is 250/300/350 (Dynamax) and 350/400/450 (Gigantamax). A full Max phase offers three turns. Damage is reported for the chosen number of offensive turns. The boss HP share is capped at 100%. Boss presets are historical measurements, as HP and effective defense can change across releases.

The solo scenario models a party of three in slot order, with 15 IVs. Ordinary turns use the chosen Fast Attack and round its Game Master duration up to half-second turns. The boss uses one selected Charged Attack at a fixed interval. Incoming damage uses the boss's community-measured effective attack CPM. The scenario uses a fixed number of meter points per Fast Attack, caps the meter at 100 and has a 300-second cutoff. The interval, meter gain and cutoff describe the scenario and are independent of the historical boss presets.

The model resolves boss hits before simultaneous Fast Attacks. It switches after a faint and spends three turns in a Max phase without advancing the scenario clock. Pure offense uses the strongest surviving Max attacker and returns to the active lead. When support is selected, the active Pokémon uses its remaining turns for Max Guard (20/40/60 HP per turn, capped at three full shields) or Max Spirit (8/12/16% of its own maximum HP per turn, floored to whole HP). The model omits charged moves for the party, manual dodging, multiparty support, energy pickups, switch delays, the boss's variable pattern and external boosts. Treat the result as a deterministic scenario estimate.

Sources: [Max Attack power measurements](https://www.reddit.com/r/TheSilphRoad/comments/1gfjczs/), [boss measurements](https://github.com/MocTalox/Max-Battle-Tests#max-battles-boss-stats-values), [support move measurements](https://www.reddit.com/r/TheSilphRoad/comments/1nmx8fb/), and [official Max Battle rules](https://scopelyexplore.helpshift.com/hc/en/5-pokemon-go/faq/1214-max-battles-and-catching-max-pokemon/).

### Max Studio Cost & Future-Proofing (`maxStudio.ts`)

- **0.5s Meter Charger Audit:** Fast Attacks with `<= 0.5s` duration are flagged as optimal Max Meter chargers (2 ticks/s); `> 1.0s` Fast Attacks trigger a slow-meter warning.
- **Dmax → Gmax Future-Proofing:** Dynamax species with canonical Gigantamax forms trigger a powercreep alert (`450` vs. `350` Lv. 3 Max power = `+28.6%` damage gap).
- **Max Move Costs (community-measured standard non-legendary):** Unlock `0 → 1`: `400 MP + 50 Candy`; Upgrade `1 → 2`: `600 MP + 100 Candy`; Upgrade `2 → 3`: `800 MP + 40 Candy XL`. Daily free collection reference: `800 MP/day`.
