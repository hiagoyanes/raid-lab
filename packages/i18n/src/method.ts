import type { Locale } from './translations';

export interface MethodSection {
  title: string;
  paragraphs: string[];
  formula?: string;
}

// "How we calculate" page. Numbers here must match packages/engine/src/ (battleModel.ts, raidTiers.ts, modifiers.ts).
export const METHOD: Record<Locale, { title: string; intro: string; sections: MethodSection[]; sourcesTitle: string }> =
  {
    pt: {
      title: 'Como calculamos',
      intro:
        'O Raid Lab estima quanto dano um atacante causa por segundo (DPS), quanto dano total ele causa antes de desmaiar (TDO) e quantos treinadores são necessários. Os números saem do game master do Pokémon GO; o que não está lá vem de medições da comunidade e está marcado abaixo.',
      sourcesTitle: 'Fontes',
      sections: [
        {
          title: 'Dano por ataque',
          formula: 'dano = ⌊0,5 × poder × ATK ÷ DEF × multiplicadores⌋ + 1',
          paragraphs: [
            'ATK e DEF já incluem o multiplicador de CP do nível (tabela completa de 1 a 51, com meios níveis). O chefe usa IVs 15/15/15 e o multiplicador do nível da reide.',
            'Multiplicadores: STAB 1,2× (também aplicado ao Chefe); eficácia de tipo (1,6× ou 0,625× por tipo); clima 1,2× só para os tipos que o clima favorece (vale para o Chefe também); amizade de 1,03× a 1,12×; Mega aliada 1,3× no mesmo tipo e 1,1× nos demais (Megas não aplicam o bônus em si mesmos); Sombroso 1,2× de ataque e 0,833× de defesa.',
          ],
        },
        {
          title: 'Energia e DPS',
          paragraphs: [
            'O atacante ganha energia com os Ataques Ágeis e com o dano recebido (0,5 de energia por PS perdido). O modelo calibrado desconta a energia desperdiçada ao desmaiar (média de metade do custo do carregado) e calcula o eDPS incluindo 2,5s médios de troca/relobby por Pokémon.',
            'Se você escolher esquivar, cada carregado do chefe causa 75% menos dano, mas custa 0,5s sem atacar.',
            'Poder de Grupo (2 a 4 jogadores) carrega a cada 18 Ataques Ágeis do grupo (9/jogador em dupla, 6 em trio, 4,5 em quarteto) e dobra (2×) o próximo carregado. Além disso, rodamos 200 simulações Monte Carlo discretas com semente determinística para estimar taxa de vitória, sobra P10–P90 e Estimator.',
          ],
        },
        {
          title: 'O chefe',
          paragraphs: [
            'Depois de cada ataque o Chefe espera de 1,5s a 2,5s (2s em média). Ele usa o carregado metade das vezes, porque passa a reide inteira com energia sobrando. Em Reides Sombrosas (N3+), o modelo inclui por padrão a fase de Fúria entre 60% e 15% de PS (+80% ATQ, 3× DEF), a menos que você ative "8 Joias Purificadas".',
            'Os Top Counters calculam a média de todos os conjuntos de ataques não legados (e sem golpes + exclusivos de Mega) do Chefe. A barra de tempo do Simulador marca o melhor caso, a média e o pior caso.',
          ],
        },
        {
          title: 'Tempo e treinadores',
          paragraphs: [
            'Tempo solo = PS do chefe ÷ DPS, mais 1s de troca a cada desmaio e 10s para voltar ao lobby a cada 6 desmaios.',
            'Limite: 180s nas reides N1 e N3, 300s nas demais. Treinadores recomendados é o menor grupo de treinadores iguais a você em que cada um termina sua parte antes do limite.',
          ],
        },
        {
          title: 'Números da comunidade',
          paragraphs: [
            'PS e multiplicador dos chefes não estão no game master: N1 600 PS, N3 3.600, Mega (N4) 9.000, N5 15.000, Mega Lendária/Primitiva 22.500. O PS de 25.000 da Super Mega (N7) ainda não foi confirmado.',
            'O tempo para voltar ao lobby (10s) também é uma estimativa.',
          ],
        },
      ],
    },
    en: {
      title: 'How we calculate',
      intro:
        'Raid Lab estimates how much damage an attacker deals per second (DPS), how much it deals before fainting (TDO) and how many trainers you need. Numbers come from the Pokémon GO game master; anything that is not there comes from community measurements and is flagged below.',
      sourcesTitle: 'Sources',
      sections: [
        {
          title: 'Damage per hit',
          formula: 'damage = ⌊0.5 × power × ATK ÷ DEF × multipliers⌋ + 1',
          paragraphs: [
            'ATK and DEF include the CP multiplier for the level (full table from 1 to 51, half levels included). The boss uses 15/15/15 IVs and the raid tier multiplier.',
            'Multipliers: STAB 1.2× (applied to the Boss too); type effectiveness (1.6× or 0.625× per type); weather 1.2× only for the types it boosts (bosses too); friendship 1.03× to 1.12×; ally Mega 1.3× same type and 1.1× otherwise (Megas never self-boost); Shadow 1.2× attack and 0.833× defense.',
          ],
        },
        {
          title: 'Energy and DPS',
          paragraphs: [
            'The attacker gains energy from fast moves and from damage taken (0.5 energy per HP lost). The calibrated model deducts expected energy lost on fainting (half the charged move cost on average) and reports eDPS including 2.5s average swap/relobby downtime per life.',
            'If you dodge, each boss charged move deals 75% less damage but costs 0.5s of attack time.',
            'Party Power (2–4 players) charges every 18 party Fast Attacks (9/trainer in duo, 6 in trio, 4.5 in quad) and doubles (2×) the next charged move. We also run 200 deterministic seeded Monte Carlo discrete simulations in a Web Worker to report win rate, P10–P90 time remaining, and Estimator.',
          ],
        },
        {
          title: 'The boss',
          paragraphs: [
            'After each move the boss waits 1.5s to 2.5s (2s on average). It uses its charged move half the time, since it has spare energy all raid long. On Tier 3+ Shadow Raids, both the analytical model and Monte Carlo include the 60%–15% HP Enrage phase (+80% ATK, 3× DEF) by default unless "8 Purified Gems" is enabled.',
            'Top Counters average across all non-legacy (and non-Mega-Plus) boss movesets. The Simulator time bar marks the best case, the average and the worst case across every boss moveset.',
          ],
        },
        {
          title: 'Time and trainers',
          paragraphs: [
            'Solo time = boss HP ÷ DPS, plus a 1s swap after each faint and 10s to rejoin the lobby every 6 faints.',
            'Timer: 180s for T1 and T3 raids, 300s for the rest. Recommended trainers is the smallest group of trainers like you where each finishes their share before the timer.',
          ],
        },
        {
          title: 'Community numbers',
          paragraphs: [
            'Boss HP and multipliers are not in the game master: T1 600 HP, T3 3,600, Mega (T4) 9,000, T5 15,000, Mega Legendary/Primal 22,500. The 25,000 HP for Super Mega (T7) is not confirmed yet.',
            'The 10s relobby time is also an estimate.',
          ],
        },
      ],
    },
  };

export const METHOD_SOURCES: { label: string; url: string }[] = [
  { label: 'Game master (alexelgt/game_masters)', url: 'https://github.com/alexelgt/game_masters' },
  { label: 'PvPoke game master (released / legacy moves)', url: 'https://github.com/pvpoke/pvpoke' },
  { label: 'Pokémon GO Wiki: Raid Battle', url: 'https://pokemongo.fandom.com/wiki/Raid_Battle' },
];

export const MAX_METHOD_SOURCE = 'https://github.com/MocTalox/Max-Battle-Tests#max-battles-boss-stats-values';

export const MAX_SUPPORT_SOURCE = 'https://www.reddit.com/r/TheSilphRoad/comments/1nmx8fb/';
