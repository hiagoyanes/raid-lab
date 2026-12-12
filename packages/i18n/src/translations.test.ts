import { describe, expect, it } from 'vitest';
import {
  formatLocalizedEffectiveness,
  getRaidTierLabel,
  localizeMoveName,
  localizePokemonName,
  TRANSLATIONS,
} from './translations';

function keys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object') return [prefix];
  return Object.entries(value)
    .flatMap(([key, item]) => keys(item, prefix + '.' + key))
    .sort();
}
it('keeps nested translation paths in sync', () => expect(keys(TRANSLATIONS.pt)).toEqual(keys(TRANSLATIONS.en)));
describe('@raid-lab/i18n localization helpers', () => {
  it('localizes official pt-BR move names and preserves English names', () => {
    expect(localizeMoveName('DRAGON_TAIL', 'Dragon Tail', 'pt')).toBe('Cauda do Dragão');
    expect(localizeMoveName('DRAGON_TAIL', 'Dragon Tail', 'en')).toBe('Dragon Tail');
    expect(localizeMoveName('NONEXISTENT_MOVE', 'Custom Move', 'pt')).toBe('Custom Move');
  });

  it('localizes Pokémon form suffixes in pt-BR and leaves English intact', () => {
    expect(localizePokemonName('Giratina (Origin)', 'pt')).toBe('Giratina (Origem)');
    expect(localizePokemonName('Mewtwo (Shadow)', 'pt')).toBe('Mewtwo (Sombroso)');
    expect(localizePokemonName('Zacian (Crowned Sword)', 'pt')).toBe('Zacian (Espada Coroada)');
    expect(localizePokemonName('Giratina (Origin)', 'en')).toBe('Giratina (Origin)');
  });

  it('returns localized labels across all raid tiers and effectiveness buckets', () => {
    for (const tier of ['1', '3', '4', '5', '6', '7', 'custom'] as const) {
      expect(getRaidTierLabel(tier, 'pt').name.length).toBeGreaterThan(0);
      expect(getRaidTierLabel(tier, 'en').name.length).toBeGreaterThan(0);
    }

    for (const locale of ['pt', 'en'] as const) {
      expect(formatLocalizedEffectiveness(2.56, locale).tone).toBe('super');
      expect(formatLocalizedEffectiveness(1.6, locale).tone).toBe('super');
      expect(formatLocalizedEffectiveness(1, locale).tone).toBe('neutral');
      expect(formatLocalizedEffectiveness(0.625, locale).tone).toBe('resist');
      expect(formatLocalizedEffectiveness(0.390625, locale).tone).toBe('resist');
    }

    expect(Object.keys(TRANSLATIONS.pt)).toEqual(Object.keys(TRANSLATIONS.en));
  });
});
