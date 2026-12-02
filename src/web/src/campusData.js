const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const weekdays = '일월화수목금토';

/** Today's date on campus as YYYY-MM-DD. */
export function todayInSeoul(now = new Date()) {
  return seoulDate.format(now);
}

function parts(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day, weekday: weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] };
}

/** "12.15(화)" */
export function formatDay(iso) {
  const { month, day, weekday } = parts(iso);
  return `${month}.${day}(${weekday})`;
}

/** "11.24" for notice lists. */
export function formatShortDate(iso) {
  const { month, day } = parts(iso);
  return `${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
}

/** "2026년 12월 2일" */
export function formatLongDate(iso) {
  const { year, month, day } = parts(iso);
  return `${year}년 ${month}월 ${day}일`;
}

export function formatRange(start, end) {
  return start === end ? formatDay(start) : `${formatDay(start)} ~ ${formatDay(end)}`;
}

const baseTitle = (title) => title.split('(')[0].trim();

/**
 * Events still running or ahead of `today`, earliest first. Back-to-back days of the same
 * event (e.g. 지정보강일 on 12.8–12.14) become one row so other events stay visible.
 */
export function upcomingEvents(events, today, limit = 5) {
  const rows = [];
  const ahead = events
    .filter((event) => event.end >= today)
    .toSorted((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  for (const event of ahead) {
    const last = rows.at(-1);
    const single = event.start === event.end;
    if (last?.group && single && baseTitle(event.title) === last.group) {
      last.end = event.end;
      last.days++;
      last.title = `${last.group} ${last.days}일`;
      continue;
    }
    if (rows.length === limit) break;
    rows.push({
      start: event.start,
      end: event.end,
      title: event.title,
      ongoing: event.start <= today,
      group: single ? baseTitle(event.title) : null,
      days: 1,
    });
  }
  return rows.map(({ start, end, title, ongoing }) => ({ start, end, title, ongoing }));
}

/** Newest posts first, without the board's pinned notices. */
export function latestNotices(items, limit = 5) {
  return items
    .filter((item) => !item.pinned)
    .toSorted((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}
