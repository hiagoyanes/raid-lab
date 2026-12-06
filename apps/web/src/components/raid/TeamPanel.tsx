// Team tab: the saved raid party and how it does against the current boss.
import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Users } from 'lucide-react';
import type { BattleConfig, Move, Pokemon, SavedTeamPokemon } from '@raid-lab/engine/types';
import { getRaidTierLabel, localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { loadTeamViewPrefs, saveTeamViewPrefs, type TeamViewPrefs } from '../../state/teamViewPrefs';
import { InfoTip } from '@raid-lab/ui';
import { PokeGenieImportButton } from './team/PokeGenieImport';
import { BoxUtilityBar } from './team/BoxUtilityBar';
import { SaveCurrentAttackerStrip } from './team/SaveCurrentAttackerStrip';
import { TeamGalleryCard } from './team/TeamGalleryCard';
import { TeamListRow } from './team/TeamListRow';
import { TeamToolbar } from './team/TeamToolbar';
import { useEnrichedTeam } from './team/useEnrichedTeam';

interface TeamPanelProps {
  team: SavedTeamPokemon[];
  config: BattleConfig;
  currentAttacker: Pokemon;
  currentFastMove: Move;
  currentChargedMove: Move;
  currentCp: number;
  defender: Pokemon;
  locale: Locale;
  onSaveCurrentAttacker: (nickname?: string) => void;
  onImportTeamMembers: (members: SavedTeamPokemon[]) => void;
  onLoadTeamMember: (member: SavedTeamPokemon) => void;
  onDeleteTeamMember: (id: string) => void;
  onClearTeam: () => void;
}

export const TeamPanel: React.FC<TeamPanelProps> = ({
  team,
  config,
  currentAttacker,
  currentFastMove,
  currentChargedMove,
  currentCp,
  defender,
  locale,
  onSaveCurrentAttacker,
  onImportTeamMembers,
  onLoadTeamMember,
  onDeleteTeamMember,
  onClearTeam,
}) => {
  const t = TRANSLATIONS[locale];
  const [viewPrefs, setViewPrefs] = useState<TeamViewPrefs>(loadTeamViewPrefs);
  const [search, setSearch] = useState('');
  useEffect(() => saveTeamViewPrefs(viewPrefs), [viewPrefs]);

  const visibleTeam = useEnrichedTeam(team, config, locale, viewPrefs.sortBy, search);
  const defenderName = localizePokemonName(defender.name, locale);
  const tierShort = getRaidTierLabel(config.raidTier, locale).short;

  return (
    <div className="space-y-6">
      <SaveCurrentAttackerStrip
        attacker={currentAttacker}
        fastMove={currentFastMove}
        chargedMove={currentChargedMove}
        cp={currentCp}
        level={config.atkLevel}
        ivs={[config.atkIV, config.defIV, config.staIV]}
        isShadow={config.atkShadow}
        locale={locale}
        onSave={onSaveCurrentAttacker}
      />

      <section className="glass-panel p-6 sm:p-7">
        <div className="flex flex-col gap-4 pb-5 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Users size={18} className="text-sky-600 dark:text-sky-400" />
              <span>{t.teamTitle}</span>
              {team.length > 0 && (
                <span className="font-mono text-sm font-semibold text-[#435E61] dark:text-[#96B1B4]">
                  {team.length}
                </span>
              )}
              <InfoTip text={t.info.team} label={t.teamTitle} />
            </h2>
            <PokeGenieImportButton team={team} locale={locale} onImport={onImportTeamMembers} />
          </div>

          <BoxUtilityBar team={team} locale={locale} onImport={onImportTeamMembers} />

          {team.length > 0 && (
            <TeamToolbar
              locale={locale}
              search={search}
              sortBy={viewPrefs.sortBy}
              layout={viewPrefs.layout}
              onSearchChange={setSearch}
              onSortChange={(sortBy) => setViewPrefs((prev) => ({ ...prev, sortBy }))}
              onLayoutChange={(layout) => setViewPrefs((prev) => ({ ...prev, layout }))}
              onClearTeam={onClearTeam}
            />
          )}
        </div>

        {team.length === 0 ? (
          <div className="py-14 text-center max-w-md mx-auto">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t.teamEmptyTitle}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t.teamEmptyBody}</p>
            <button
              type="button"
              onClick={() => onSaveCurrentAttacker()}
              className="mt-5 inline-flex items-center gap-2 rounded-[16px] bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
            >
              <BookmarkPlus size={15} />
              <span>{t.teamSaveCurrentTitle}</span>
            </button>
          </div>
        ) : visibleTeam.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t.teamSearchEmpty}</p>
        ) : viewPrefs.layout === 'list' ? (
          <ul className="mt-5 overflow-hidden rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.09] divide-y divide-slate-900/[0.06] dark:divide-white/[0.07] bg-white/40 dark:bg-white/[0.02]">
            {visibleTeam.map((entry) => (
              <TeamListRow
                key={entry.member.id}
                entry={entry}
                locale={locale}
                onLoad={() => onLoadTeamMember({ ...entry.member, chargedMoveId: entry.bestChargedMoveId })}
                onDelete={() => onDeleteTeamMember(entry.member.id)}
              />
            ))}
          </ul>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleTeam.map((entry) => (
              <TeamGalleryCard
                key={entry.member.id}
                entry={entry}
                defenderName={defenderName}
                tierShort={tierShort}
                locale={locale}
                onLoad={() => onLoadTeamMember({ ...entry.member, chargedMoveId: entry.bestChargedMoveId })}
                onDelete={() => onDeleteTeamMember(entry.member.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
