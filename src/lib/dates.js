const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** Monday-based week start, matching "Dec 14 – 17" for Thu Dec 17. */
export const startOfWeek = (d = new Date()) => {
  const x = startOfDay(d);
  const diff = (x.getDay() + 6) % 7;
  return addDays(x, -diff);
};

export const startOfMonth = (d = new Date()) => {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
};

export const isSameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

export const daysBetween = (from, to) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);

const fmt = (opts) => new Intl.DateTimeFormat('en-US', opts);
const weekdayShort = fmt({ weekday: 'short' });
const weekdayLong = fmt({ weekday: 'long' });
const monthDay = fmt({ month: 'short', day: 'numeric' });
const time = fmt({ hour: 'numeric', minute: '2-digit' });
const monthLong = fmt({ month: 'long' });
const monthShort = fmt({ month: 'short' });

/** "Thu, Dec 17" */
export const formatDay = (d) => `${weekdayShort.format(new Date(d))}, ${monthDay.format(new Date(d))}`;
/** "Dec 17" */
export const formatShort = (d) => monthDay.format(new Date(d));
/** "10:05 AM" */
export const formatTime = (d) => time.format(new Date(d));
/** "December" */
export const formatMonth = (d = new Date()) => monthLong.format(new Date(d));
export const formatMonthShort = (d = new Date()) => monthShort.format(new Date(d));

/** Day group heading: Today / Yesterday / weekday (this week) / Mon, Dec 7 */
export const dayGroupLabel = (d, now = new Date()) => {
  const diff = daysBetween(d, now);
  if (diff === 0) return { day: 'Today', date: formatDay(d) };
  if (diff === 1) return { day: 'Yesterday', date: formatDay(d) };
  if (diff > 1 && diff < 7) return { day: weekdayLong.format(new Date(d)), date: formatShort(d) };
  return { day: weekdayShort.format(new Date(d)), date: formatShort(d) };
};

/** "Due Sat, Dec 19" / "Due today" / "Due tomorrow" */
export const dueLabel = (due, now = new Date()) => {
  if (!due) return '';
  const diff = daysBetween(now, due);
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  if (diff === -1) return 'Due yesterday';
  if (diff > 1 && diff < 7) return `Due ${formatDay(due)}`;
  return `Due ${formatDay(due)}`;
};

/** "in 2 days", "today", "tomorrow", "3 days ago" */
export const relativeDays = (d, now = new Date()) => {
  const diff = daysBetween(now, d);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  if (diff > 1) return `in ${diff} days`;
  return `${-diff} days ago`;
};

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
};

/** "Last seen 5 min ago" / "Last seen today at 9:10 AM" / "Last seen Dec 17" */
export const lastSeenLabel = (d, now = new Date()) => {
  if (!d) return 'Not seen yet';
  const minutes = Math.max(1, Math.round((now - new Date(d)) / 60000));
  if (minutes < 60) return `Last seen ${minutes} min ago`;
  const days = daysBetween(d, now);
  if (days <= 0) return `Last seen today at ${formatTime(d)}`;
  if (days === 1) return `Last seen yesterday at ${formatTime(d)}`;
  return `Last seen ${formatShort(d)}`;
};

/** Due-date presets used on the add forms. */
export const DUE_PRESETS = [
  { key: 'today', label: 'Today', days: 0 },
  { key: 'tomorrow', label: 'Tomorrow', days: 1 },
  { key: 'plus2', label: '+2 days', days: 2 },
  { key: 'nextweek', label: 'Next week', days: 7 },
];

export const defaultDue = () => addDays(startOfDay(), 2);

/** yyyy-mm-dd in local time, for <input type="date"> */
export const toInputDate = (d) => {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
};

export const fromInputDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** The API stores due dates as UTC midnight; read them as that calendar day. */
export const dueAsLocal = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Send a local calendar day as UTC midnight so every timezone sees the same day. */
export const dueToApi = (d) => {
  const x = new Date(d);
  return new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())).toISOString();
};
