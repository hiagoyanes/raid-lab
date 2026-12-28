import { pathToFileURL } from 'node:url';
import { readEventSnapshot } from '../packages/data/scripts/build-events.mjs';

const dayMs = 24 * 60 * 60 * 1000;

// Treat a floating timestamp as a calendar value independent of the runner's time zone.
function calendarTime(time) {
  if (!time) return NaN;
  return Date.parse(time.endsWith('Z') ? time : `${time}Z`);
}

function linkLabel(name) {
  // Upstream titles are plain text, including anything that resembles Markdown or HTML.
  return name.replace(/\s+/g, ' ').replace(/[&<>[\]\\`*_~]/g, (char) => `&#${char.charCodeAt(0)};`);
}

function eventLine({ name, url, start, end }) {
  const startUtc = start.endsWith('Z');
  const endUtc = end.endsWith('Z');
  const format = (time) => time.slice(0, 16).replace('T', ' ');
  if (startUtc === endUtc) {
    const clock = startUtc ? 'UTC' : 'local time';
    return `- [${linkLabel(name)}](${url}) · ${format(start)} to ${format(end)} (${clock})`;
  }
  return `- [${linkLabel(name)}](${url}) · ${format(start)} (${startUtc ? 'UTC' : 'local time'}) to ${format(end)} (${endUtc ? 'UTC' : 'local time'})`;
}

export function buildWeeklyDigest(snapshot, now) {
  const age = now.valueOf() - Date.parse(snapshot.updatedAt);
  if (!Number.isFinite(age) || age < 0 || age >= 2 * dayMs) {
    throw new Error('The event snapshot must be less than 48 hours old. Refresh and review it first.');
  }

  const firstDay = now.toISOString().slice(0, 10);
  const start = Date.parse(firstDay);
  const lastDay = new Date(start + 6 * dayMs).toISOString().slice(0, 10);
  const end = start + 7 * dayMs;
  const events = snapshot.events
    .filter((event) => calendarTime(event.start) < end && calendarTime(event.end) > start)
    .sort((a, b) => calendarTime(a.start) - calendarTime(b.start) || a.id.localeCompare(b.id, 'en'));

  const raidLines = Array.isArray(snapshot.raids)
    ? snapshot.raids
        .filter((r) => /5-Star|Mega/i.test(r.tier || ''))
        .slice(0, 8)
        .map((r) => `- **${linkLabel(r.name)}** (${linkLabel(r.tier)})`)
    : [];

  return [
    '# Raid Lab weekly digest',
    '',
    `**${firstDay} to ${lastDay}** · Editorial draft`,
    '',
    '## Pokémon GO events',
    '',
    ...(events.length ? events.map(eventLine) : ['No dated events in the snapshot overlap this window.']),
    ...(raidLines.length ? ['', '## Active Raid Rotation', '', ...raidLines] : []),
    '',
    `Source snapshot updated ${snapshot.updatedAt}. Confirm timings and availability against each linked event before publication.`,
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.stdout.write(buildWeeklyDigest(readEventSnapshot(), new Date()));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
