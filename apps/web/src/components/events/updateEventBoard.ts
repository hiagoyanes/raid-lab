/** Floating timestamps are compared against the visitor's wall clock represented as UTC. */
export function eventStatus(
  start: string | undefined,
  end: string | undefined,
  clock: number,
  wallClock: number = clock
) {
  const timestamp = (value: string) => Date.parse(value.endsWith('Z') ? value : value + 'Z');
  const clockFor = (value: string) => (value.endsWith('Z') ? clock : wallClock);
  if (end && clockFor(end) >= timestamp(end)) return 'ended';
  if (start && clockFor(start) < timestamp(start)) return 'upcoming';
  return start && end ? 'current' : 'unconfirmed';
}

export function updateEventBoard(board: HTMLElement, now: Date): void {
  const locale = board.dataset.locale;
  const local = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const floating = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
  const wallClock = now.valueOf() - now.getTimezoneOffset() * 60_000;
  const instant = now.valueOf();
  let shown = 0;

  for (const row of board.querySelectorAll<HTMLElement>('[data-event-start]')) {
    const { eventStart, eventEnd } = row.dataset;
    const status = eventStatus(eventStart, eventEnd, instant, wallClock);

    row.hidden = status === 'ended';
    if (!row.hidden) shown++;
    row.querySelector('[data-event-current]')?.toggleAttribute('hidden', status !== 'current');
    row.querySelector('[data-event-upcoming]')?.toggleAttribute('hidden', status !== 'upcoming');

    for (const clock of row.querySelectorAll<HTMLTimeElement>('time[datetime]')) {
      if (!clock.dateTime) continue;
      const isUtc = clock.dateTime.endsWith('Z');
      const value = isUtc ? clock.dateTime : clock.dateTime + 'Z';
      clock.textContent = (isUtc ? local : floating).format(new Date(value));
    }
  }

  board.querySelector('[data-empty-schedule]')?.toggleAttribute('hidden', shown > 0);
  const stale = instant >= Number(board.dataset.raidExpiry);
  board.querySelector('[data-raid-list]')?.toggleAttribute('hidden', stale);
  board.querySelector('[data-raid-stale]')?.toggleAttribute('hidden', !stale);
}

export function watchEventBoard() {
  const board = document.querySelector<HTMLElement>('[data-event-board]');
  if (!board) return;
  let timer: number;
  const refresh = () => {
    window.clearTimeout(timer);
    const now = new Date();
    updateEventBoard(board, now);
    const remaining = Number(board.dataset.raidExpiry) - now.valueOf();
    timer = window.setTimeout(refresh, remaining > 0 ? Math.min(remaining, 60_000) : 60_000);
  };
  refresh();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}
