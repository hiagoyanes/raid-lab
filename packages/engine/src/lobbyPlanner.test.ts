import { describe, expect, it } from 'vitest';
import { buildDefaultLobbyPlan, sanitizeLobbyPlan, savedTeamToBoxSlots, simulateLobbyPlan } from './lobbyPlanner';
import { machampVsTyranitar } from './testFixtures';

describe('lobbyPlanner pure engine', () => {
  it('builds a ready-to-run Duo plan and simulates Party Power scaling', () => {
    const base = buildDefaultLobbyPlan(machampVsTyranitar({ raidTier: '5' }));
    expect(base.trainers).toHaveLength(2);
    expect(base.partyPowerEnabled).toBe(true);

    const withPP = simulateLobbyPlan(base, { runs: 80, seed: 42 })!;
    const withoutPP = simulateLobbyPlan({ ...base, partyPowerEnabled: false }, { runs: 80, seed: 42 })!;
    expect(withPP.effectivePartySize).toBe(2);
    expect(withoutPP.effectivePartySize).toBe(1);
    expect(withPP.mc.timeToWin.mean).toBeLessThan(withoutPP.mc.timeToWin.mean);
  });

  it('uses saved Box roster when trainer enables useBox', () => {
    const plan = buildDefaultLobbyPlan(machampVsTyranitar({ raidTier: '5' }));
    plan.trainers[0].useBox = true;
    const savedTeam = [
      {
        id: 'b1',
        pokemonId: 'lucario',
        level: 40,
        atkIV: 15,
        defIV: 15,
        staIV: 15,
        fastMoveId: 'FORCE_PALM',
        chargedMoveId: 'AURA_SPHERE',
        isShadow: false,
        createdAt: 1,
      },
    ];
    const res = simulateLobbyPlan(plan, { savedTeam, runs: 50, seed: 10 })!;
    expect(res).not.toBeNull();
    expect(res.mc.winRate).toBeGreaterThan(0);

    // Embedded boxSlots must reproduce identically even in a browser with an empty Box.
    const portablePlan = {
      ...plan,
      trainers: plan.trainers.map((tr, i) => (i === 0 ? { ...tr, boxSlots: savedTeamToBoxSlots(savedTeam) } : tr)),
    };
    const resEmptyBrowser = simulateLobbyPlan(portablePlan, { savedTeam: [], runs: 50, seed: 10 })!;
    expect(resEmptyBrowser.mc.winRate).toBe(res.mc.winRate);
    expect(resEmptyBrowser.mc.timeToWin.p50).toBe(res.mc.timeToWin.p50);
  });

  it('sanitizes hostile, malformed, and out-of-range lobby payloads safely', () => {
    const fallback = buildDefaultLobbyPlan(machampVsTyranitar());
    expect(sanitizeLobbyPlan(null, fallback)).toEqual(fallback);
    const cleaned = sanitizeLobbyPlan(
      {
        bossId: '__proto__',
        raidTier: 'invalid',
        weather: 'tornado',
        friendship: 99,
        megaLobbyBoost: 5,
        purifiedGems: -10,
        superMegaShields: 999,
        trainers: [
          {
            label: '   ',
            pokemonId: 'nope',
            level: 999,
            fastMoveId: 'bad',
            chargedMoveId: 'bad',
            useBox: true,
            boxSlots: [
              {
                pokemonId: '__proto__',
                level: 40,
                ivs: [15, 15, 15],
                fastMoveId: 'COUNTER',
                chargedMoveId: 'DYNAMIC_PUNCH',
                isShadow: false,
              },
              {
                pokemonId: 'lucario',
                level: 80,
                ivs: [99, -2, 12],
                fastMoveId: 'FORCE_PALM',
                chargedMoveId: 'AURA_SPHERE',
                isShadow: false,
              },
            ],
          },
        ],
      },
      fallback
    );
    expect(cleaned.bossId).toBe(fallback.bossId);
    expect(cleaned.raidTier).toBe(fallback.raidTier);
    expect(cleaned.weather).toBe(fallback.weather);
    expect(cleaned.friendship).toBe(fallback.friendship);
    expect(cleaned.megaLobbyBoost).toBe(fallback.megaLobbyBoost);
    expect(cleaned.purifiedGems).toBe(0);
    expect(cleaned.superMegaShields).toBe(12);
    expect(cleaned.trainers[0].level).toBe(51);
    expect(cleaned.trainers[0].label).toBe('P1');
    expect(cleaned.trainers[0].boxSlots).toHaveLength(1);
    expect(cleaned.trainers[0].boxSlots?.[0]).toEqual({
      pokemonId: 'lucario',
      level: 51,
      ivs: [15, 0, 12],
      fastMoveId: 'FORCE_PALM',
      chargedMoveId: 'AURA_SPHERE',
      isShadow: false,
    });
  });

  it('preserves level 53 for Mega/Primal attackers and clamps non-Megas to 51', () => {
    const fallback = buildDefaultLobbyPlan(machampVsTyranitar());
    const cleaned = sanitizeLobbyPlan(
      {
        trainers: [
          {
            label: 'Mega P1',
            pokemonId: 'rayquaza_mega',
            level: 53,
            fastMoveId: 'DRAGON_TAIL',
            chargedMoveId: 'DRAGON_ASCENT',
            useBox: true,
            boxSlots: [
              {
                pokemonId: 'rayquaza_mega',
                level: 53,
                ivs: [15, 15, 15],
                fastMoveId: 'DRAGON_TAIL',
                chargedMoveId: 'DRAGON_ASCENT',
                isShadow: false,
              },
              {
                pokemonId: 'lucario',
                level: 53,
                ivs: [15, 15, 15],
                fastMoveId: 'FORCE_PALM',
                chargedMoveId: 'AURA_SPHERE',
                isShadow: false,
              },
            ],
          },
        ],
      },
      fallback
    );
    expect(cleaned.trainers[0].level).toBe(53);
    expect(cleaned.trainers[0].boxSlots?.[0].level).toBe(53);
    expect(cleaned.trainers[0].boxSlots?.[1].level).toBe(51);

    const slots = savedTeamToBoxSlots([
      {
        id: 'm53',
        pokemonId: 'rayquaza_mega',
        level: 53,
        atkIV: 15,
        defIV: 15,
        staIV: 15,
        fastMoveId: 'DRAGON_TAIL',
        chargedMoveId: 'DRAGON_ASCENT',
        isShadow: false,
        createdAt: 1,
      },
    ]);
    expect(slots[0].level).toBe(53);
  });

  it('returns null for unknown boss or empty trainers', () => {
    const plan = buildDefaultLobbyPlan(machampVsTyranitar());
    expect(simulateLobbyPlan({ ...plan, bossId: 'nope' })).toBeNull();
    expect(simulateLobbyPlan({ ...plan, trainers: [] })).toBeNull();
  });
});
