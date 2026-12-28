import { describe, expect, it } from 'vitest';
import { eventStatus } from './updateEventBoard';

describe('event window', () => {
  const start = '2026-12-05T14:00:00.000';
  const end = '2026-12-05T17:00:00.000';

  it('compares a floating event against local 14:30 and a worldwide event against 17:30 UTC', () => {
    const localWallClock = Date.parse('2026-12-05T14:30:00Z');
    const instant = Date.parse('2026-12-05T17:30:00Z');
    expect(eventStatus(start, end, localWallClock)).toBe('current');
    expect(eventStatus(start + 'Z', end + 'Z', instant)).toBe('ended');
  });

  it('uses an inclusive start and exclusive end without guessing an unknown end', () => {
    expect(eventStatus(start, end, Date.parse(start + 'Z') - 1)).toBe('upcoming');
    expect(eventStatus(start, end, Date.parse(start + 'Z'))).toBe('current');
    expect(eventStatus(start, end, Date.parse(end + 'Z'))).toBe('ended');
    expect(eventStatus(start, '', Date.parse(start + 'Z'))).toBe('unconfirmed');
  });

  it('evaluates UTC and local boundaries independently on mixed-clock events', () => {
    const utcStart = '2026-12-31T20:00:00.000Z';
    const localEnd = '2026-12-31T23:59:00.000';
    // 2026-12-31T21:00Z is 18:00 in UTC-3 (ongoing) and 06:00 Jan 1 in UTC+9 (ended).
    const instant = Date.parse('2026-12-31T21:00:00.000Z');
    const saoPauloWall = instant - 3 * 3_600_000;
    const tokyoWall = instant + 9 * 3_600_000;
    expect(eventStatus(utcStart, localEnd, instant, saoPauloWall)).toBe('current');
    expect(eventStatus(utcStart, localEnd, instant, tokyoWall)).toBe('ended');

    // Before UTC start, even if local wall clock in UTC+9 is already past the time-of-day.
    const beforeUtcStart = Date.parse('2026-12-31T19:30:00.000Z');
    const beforeLocalEnd = beforeUtcStart - 3 * 3_600_000;
    expect(eventStatus(utcStart, localEnd, beforeUtcStart, beforeLocalEnd)).toBe('upcoming');

    // Local start -> UTC end uses wall clock for start and instant for end.
    const localStart = '2026-12-31T18:00:00.000';
    const utcEnd = '2026-12-31T22:00:00.000Z';
    expect(eventStatus(localStart, utcEnd, instant, saoPauloWall)).toBe('current');
    expect(eventStatus(localStart, utcEnd, Date.parse('2026-12-31T22:00:00.000Z'), saoPauloWall)).toBe('ended');
    expect(eventStatus(localStart, utcEnd, instant, Date.parse('2026-12-31T17:59:00.000Z'))).toBe('upcoming');
  });
});
