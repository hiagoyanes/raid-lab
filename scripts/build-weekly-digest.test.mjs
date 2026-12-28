import { expect, test } from 'vitest';
import { buildWeeklyDigest } from './build-weekly-digest.mjs';

const now = new Date('2026-12-28T11:45:00.000Z');
const updatedAt = '2026-12-27T12:00:00.000Z';
const event = (id, start, end, name = id) => ({
  id,
  name,
  url: `https://leekduck.com/events/${id}/`,
  start,
  end,
});

test('selects overlapping events across a year boundary and labels both clock types', () => {
  const digest = buildWeeklyDigest(
    {
      updatedAt,
      events: [
        event('outside', '2027-01-04T00:00:00.000', '2027-01-04T01:00:00.000'),
        event('local', '2027-01-03T22:00:00.000', '2027-01-04T00:00:00.000'),
        event('ongoing', '2026-12-01T10:00:00.000Z', '2026-12-28T00:30:00.000Z', '[Title]\n<script> & text'),
        event('finished', '2026-12-27T10:00:00.000Z', '2026-12-28T00:00:00.000Z'),
        event('undated', null, '2026-12-29T10:00:00.000'),
      ],
    },
    now
  );
  expect(digest).toContain('2026-12-28 to 2027-01-03');
  expect(digest).toContain(
    '[&#91;Title&#93; &#60;script&#62; &#38; text](https://leekduck.com/events/ongoing/) · 2026-12-01 10:00 to 2026-12-28 00:30 (UTC)'
  );
  expect(digest).toContain('2027-01-03 22:00 to 2027-01-04 00:00 (local time)');
  expect(digest.indexOf('/ongoing/')).toBeLessThan(digest.indexOf('/local/'));
  expect(digest).not.toMatch(/outside|finished|undated/);
});

test('labels both clocks individually when an event mixes UTC and local wall time', () => {
  const digest = buildWeeklyDigest(
    {
      updatedAt,
      events: [event('mixed', '2026-11-17T01:00:00.000Z', '2026-12-31T23:59:00.000', 'Mixed Event')],
    },
    now
  );
  expect(digest).toContain(
    '[Mixed Event](https://leekduck.com/events/mixed/) · 2026-11-17 01:00 (UTC) to 2026-12-31 23:59 (local time)'
  );
});

test('rejects stale and future snapshots and reports a valid empty window', () => {
  expect(() => buildWeeklyDigest({ updatedAt: '2026-12-26T11:45:00.000Z', events: [] }, now)).toThrow(/48 hours/);
  expect(() => buildWeeklyDigest({ updatedAt: '2026-12-28T11:45:00.001Z', events: [] }, now)).toThrow(/48 hours/);
  expect(buildWeeklyDigest({ updatedAt, events: [] }, now)).toContain('No dated events');
});
