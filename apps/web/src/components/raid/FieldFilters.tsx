import { GlassSelect } from '@raid-lab/ui';
import { useRef, type ReactNode } from 'react';
import { WEATHER_CONDITIONS } from '@raid-lab/engine';
import type { BattleConfig } from '@raid-lab/engine/types';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { BattleModifiersBar } from './BattleModifiersBar';

interface Props {
  config: BattleConfig;
  locale: Locale;
  onChange: (p: Partial<BattleConfig>) => void;
  level?: number;
  setLevel?: (n: number) => void;
  children?: ReactNode;
}
export function FieldFilters({ config, locale, onChange, level, setLevel, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const t = TRANSLATIONS[locale],
    l = level ?? config.atkLevel;
  return (
    <div className="field-filters">
      <div>
        <span>{t.weatherBoost}</span>
        <GlassSelect
          value={config.weather}
          options={WEATHER_CONDITIONS.map((value) => ({
            value,
            label: value === 'none' ? t.weatherNone : t.weatherNames[value],
          }))}
          ariaLabel={t.weatherBoost}
          onChange={(weather) => onChange({ weather })}
        />
      </div>
      <div>
        <span>{t.lvShort}</span>
        <GlassSelect
          value={l}
          options={[...new Set([30, 40, 50, l])]
            .sort((a, b) => a - b)
            .map((value) => ({ value, label: String(value) }))}
          ariaLabel={t.lvShort}
          onChange={(atkLevel) => (setLevel ? setLevel(atkLevel) : onChange({ atkLevel }))}
        />
      </div>
      <div>
        <span>{t.partyPower}</span>
        <GlassSelect
          value={config.partyPower}
          options={[1, 2, 3, 4].map((value) => ({ value, label: value === 1 ? 'Solo' : String(value) }))}
          ariaLabel={t.partyPower}
          onChange={(partyPower) => onChange({ partyPower })}
        />
      </div>
      <button
        type="button"
        className="go-cta"
        onClick={() => dialog.current?.showModal()}
        aria-label={t.modifiersAria}
        aria-haspopup="dialog"
      >
        •••
      </button>
      <dialog className="field-sheet" ref={dialog} aria-label={t.modifiersAria}>
        <form method="dialog" className="flex items-center justify-between">
          <strong>{t.modifiersAria}</strong>
          <button className="go-cta px-4">OK</button>
        </form>
        {children}
        <div className="my-3">
          <GlassSelect
            value={config.superMegaLevel ?? 1}
            options={[1, 2, 3, 4].map((value) => ({
              value,
              label: 'Super Mega ' + value + ' · ' + (9 + value) / 10 + '× ' + (value === 4 ? '+2' : ''),
            }))}
            ariaLabel="Super Mega"
            onChange={(superMegaLevel) => onChange({ superMegaLevel })}
          />
        </div>
        <div className="my-3">
          <GlassSelect
            value={config.relobbySeconds ?? 10}
            options={[5, 10, 15, 20].map((value) => ({ value, label: 'Relobby · ' + value + ' s' }))}
            ariaLabel="Relobby"
            onChange={(relobbySeconds) => onChange({ relobbySeconds })}
          />
        </div>
        <label className="min-h-11 flex gap-2 items-center">
          <input
            type="checkbox"
            checked={Boolean(config.soloMega)}
            onChange={(e) => onChange({ soloMega: e.target.checked })}
          />
          Mega / Primal · {t.field.revive}
        </label>
        <BattleModifiersBar config={config} locale={locale} onChange={onChange} />
      </dialog>
    </div>
  );
}
