import { describe, expect, it } from 'vitest';
import { buildSearchString } from './searchStrings';

describe('buildSearchString', () => {
  it('builds official pt-BR search strings with flags, types, CP, age, and exclusions', () => {
    const str = buildSearchString({
      locale: 'pt',
      flags: ['hundo', 'shadow', 'legendary'],
      types: ['Dragon', 'Flying'],
      minCp: 2000,
      maxCp: 4000,
      ageDays: 7,
      excludeFavorites: true,
      excludeShiny: true,
    });
    expect(str).toBe('4*&sombroso&lendário&dragão,voador&pc2000-4000&idade0-7&!favorito&!brilhante');
  });

  it('builds official English search strings', () => {
    const str = buildSearchString({
      locale: 'en',
      flags: ['shiny', 'lucky', 'dynamax'],
      types: ['Fire'],
      minCp: 1500,
      excludeFavorites: true,
    });
    expect(str).toBe('shiny&lucky&dinamax'.replace('dinamax', 'dynamax') + '&fire&cp1500-&!favorite');
  });

  it('returns empty string when no filters are active', () => {
    expect(buildSearchString({ locale: 'pt', flags: [] })).toBe('');
  });

  it('supports Mega Level 4 in megaEvolved search tokens', () => {
    expect(buildSearchString({ locale: 'pt', flags: ['megaEvolved'] })).toBe('mega1-4');
    expect(buildSearchString({ locale: 'en', flags: ['megaEvolved'] })).toBe('mega1-4');
  });
});
