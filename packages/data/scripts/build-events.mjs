import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { loadSource, serializeSnapshot, writeValidatedJsonAtomic } from './data-sources.mjs';

const snapshotPath = fileURLToPath(new URL('../snapshots/live-events.json', import.meta.url));
const maxRecords = 1000;

function text(value, field, max = 240) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`Invalid ${field}`);
  return value.trim().replace(/&(?:amp|quot|lt|gt|#39);/g, (entity) => {
    return { '&amp;': '&', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&#39;': "'" }[entity];
  });
}

function normalizeTime(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/.test(value)) {
    throw new Error('Invalid event timestamp');
  }
  const utc = value.endsWith('Z');
  const withoutZone = value.replace(/Z$/, '');
  const normalized = withoutZone.includes('.') ? withoutZone : withoutZone + '.000';
  const date = new Date(normalized + 'Z');
  if (!Number.isFinite(date.valueOf()) || date.toISOString() !== normalized + 'Z') {
    throw new Error('Invalid calendar date');
  }
  return normalized + (utc ? 'Z' : '');
}

const HOUR_MS = 3_600_000;

function isValidTimeRange(start, end) {
  const startUtc = start.endsWith('Z');
  const endUtc = end.endsWith('Z');
  if (startUtc === endUtc) return start < end;
  const startMs = Date.parse(startUtc ? start : `${start}Z`);
  const endMs = Date.parse(endUtc ? end : `${end}Z`);
  // Floating local times can correspond to any offset between UTC+14 (earliest) and UTC-12 (latest).
  const earliestStartMs = startUtc ? startMs : startMs - 14 * HOUR_MS;
  const latestEndMs = endUtc ? endMs : endMs + 12 * HOUR_MS;
  return earliestStartMs < latestEndMs;
}

function normalizeFeed(raw, label, normalize, key) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > maxRecords) {
    throw new Error(`Invalid ${label} feed size`);
  }
  const seen = new Set();
  return raw.map((item) => {
    const row = normalize(item);
    const id = key(row);
    if (seen.has(id)) throw new Error(`Duplicate ${label} record: ${id}`);
    seen.add(id);
    return row;
  });
}

function optionalEventImage(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  if (!/^https:\/\/(?:cdn\.)?leekduck\.com\//.test(trimmed)) return undefined;
  return trimmed;
}

function optionalHeading(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 80) return undefined;
  return trimmed;
}

export function normalizeEvents(raw) {
  return normalizeFeed(
    raw,
    'event',
    (item) => {
      const id = text(item?.eventID, 'event ID', 200);
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) throw new Error('Invalid event ID');
      if (item.link !== `https://leekduck.com/events/${id}/`) throw new Error('Unexpected event URL');
      const start = normalizeTime(item.start);
      const end = normalizeTime(item.end);
      if (start && end && !isValidTimeRange(start, end)) {
        throw new Error(`Invalid time range for ${id}`);
      }
      const image = optionalEventImage(item.image);
      const heading = optionalHeading(item.heading);
      return {
        id,
        name: text(item.name, 'event name'),
        url: item.link,
        start,
        end,
        ...(image ? { image } : {}),
        ...(heading ? { heading } : {}),
      };
    },
    (event) => event.id
  );
}

export function normalizeRaids(raw) {
  return normalizeFeed(
    raw,
    'raid',
    (item) => {
      const name = text(item?.name, 'raid name');
      const tier = text(item.tier, 'raid tier', 80);
      if (typeof item.canBeShiny !== 'boolean') throw new Error('Invalid shiny availability');
      return { name, tier, shiny: item.canBeShiny };
    },
    (raid) => `${raid.tier}/${raid.name}`
  );
}

function loadFeed(label, file, normalize) {
  const asset = `${label}.json`;
  return loadSource({
    label,
    file,
    sources: [
      { name: 'ScrapedDuck', url: `https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/${asset}` },
      { name: 'ScrapedDuck (jsDelivr)', url: `https://cdn.jsdelivr.net/gh/bigfoott/ScrapedDuck@data/${asset}` },
    ],
    check: normalize,
  });
}

export function readEventSnapshot() {
  const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
  if (!normalizeTime(snapshot.updatedAt)?.endsWith('Z')) throw new Error('Invalid snapshot timestamp');
  normalizeEvents(
    snapshot.events.map((event) => ({
      ...event,
      eventID: event.id,
      link: event.url,
    }))
  );
  normalizeRaids(snapshot.raids.map((raid) => ({ ...raid, canBeShiny: raid.shiny })));
  return snapshot;
}

async function main(args) {
  // Local builds and previews use the reviewed snapshot. Production refresh is opt-in.
  if (args.includes('--pages') && (process.env.CF_PAGES_BRANCH !== 'main' || process.env.REFRESH_EVENTS !== '1'))
    return;
  const dryRun = args.includes('--dry-run');
  const fileOption = (name) => {
    const index = args.indexOf(name);
    if (index === -1) return undefined;
    const path = args[index + 1];
    if (!path || path.startsWith('--')) throw new Error(`${name} requires a JSON file`);
    return path;
  };

  if (args.includes('--offline')) {
    const snapshot = readEventSnapshot();
    console.log(`Verified offline snapshot: ${snapshot.events.length} events, ${snapshot.raids.length} raid bosses`);
    return;
  }

  const [events, raids] = await Promise.all([
    loadFeed('events', fileOption('--events'), normalizeEvents),
    loadFeed('raids', fileOption('--raids'), normalizeRaids),
  ]);
  const snapshot = {
    updatedAt: new Date().toISOString(),
    events: normalizeEvents(events.value),
    raids: normalizeRaids(raids.value),
  };
  if (!dryRun) writeValidatedJsonAtomic(snapshotPath, serializeSnapshot(snapshot));
  console.log(`${snapshot.events.length} events, ${snapshot.raids.length} raid bosses${dryRun ? ' [dry-run]' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
