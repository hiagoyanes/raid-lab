import type { TopCounterFilters, TopCounterSort } from '@raid-lab/engine/types';

// The Top Counters tab's own settings (filters, sort, counter level), saved per
// browser like the rest of the config. Reads must survive blocked storage.

const TOP_COUNTERS_KEY = 'raidlab_top_counters_v1';

export interface TopCountersPrefs {
  filters: TopCounterFilters;
  sortBy: TopCounterSort;
  counterLevel: number;
}

export const COUNTER_LEVELS = [30, 40, 50] as const;
const SORTS: readonly TopCounterSort[] = ['edps', 'dps', 'tdo', 'er'];

export const DEFAULT_TOP_COUNTERS_PREFS: TopCountersPrefs = {
  filters: { includeMega: true, oneMega: false, includeElite: true, includeShadow: true, includeUnreleased: false },
  sortBy: 'edps',
  counterLevel: 40,
};

/** Keep only well-typed values from untrusted input, falling back to the defaults field by field. */
export function sanitizeTopCountersPrefs(input: unknown): TopCountersPrefs {
  const defaults = DEFAULT_TOP_COUNTERS_PREFS;
  if (!input || typeof input !== 'object') return defaults;
  const src = input as Partial<Record<keyof TopCountersPrefs, unknown>>;
  const filters = { ...defaults.filters };
  if (src.filters && typeof src.filters === 'object') {
    const raw = src.filters as Record<string, unknown>;
    for (const key of Object.keys(filters) as (keyof TopCounterFilters)[]) {
      if (typeof raw[key] === 'boolean') filters[key] = raw[key];
    }
  }
  const sortBy = SORTS.includes(src.sortBy as TopCounterSort) ? (src.sortBy as TopCounterSort) : defaults.sortBy;
  const counterLevel = (COUNTER_LEVELS as readonly unknown[]).includes(src.counterLevel)
    ? (src.counterLevel as number)
    : defaults.counterLevel;
  return { filters, sortBy, counterLevel };
}

export function loadTopCountersPrefs(): TopCountersPrefs {
  try {
    const raw = window.localStorage.getItem(TOP_COUNTERS_KEY);
    return sanitizeTopCountersPrefs(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_TOP_COUNTERS_PREFS;
  }
}

export function saveTopCountersPrefs(prefs: TopCountersPrefs): void {
  try {
    window.localStorage.setItem(TOP_COUNTERS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage full or blocked: the tab still works with what's on screen.
  }
}
