import { dueAsLocal, dueLabel, formatShort, formatTime, isSameDay, startOfDay } from './dates';

export const STATUS_KEY = { Pending: 'pending', 'In Progress': 'progress', Done: 'done' };
export const STATUS_LABEL = { pending: 'Pending', progress: 'In Progress', done: 'Done' };
export const STATUS_API = { pending: 'Pending', progress: 'In Progress', done: 'Done' };
export const STATUSES = ['pending', 'progress', 'done'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

export const statusKey = (task) => STATUS_KEY[task?.status] || 'pending';

export const TAG_COLORS = ['rose', 'teal', 'ochre', 'plum', 'slate', 'olive'];

// Older tasks stored hex colours; map them onto the nearest tag colour.
const LEGACY_HEX = {
  '#c4506a': 'rose',
  '#2c8582': 'teal',
  '#b07e22': 'ochre',
  '#8c4f8e': 'plum',
  '#5b6876': 'slate',
  '#5b6b7c': 'slate',
  '#6e8636': 'olive',
};

export const tagColorKey = (color) => {
  if (!color) return 'slate';
  const c = String(color).toLowerCase();
  if (TAG_COLORS.includes(c)) return c;
  return LEGACY_HEX[c] || 'slate';
};

export const hasTag = (task) => Boolean(task?.tag?.name);

/** Meta line for your own update: "Medium · Due Sat, Dec 19" or "High · Done today". */
export const ownMeta = (task, { withPriority = true } = {}) => {
  const parts = [];
  if (withPriority) parts.push(task.priority);
  if (task.status === 'Done') {
    const doneAt = new Date(task.updatedAt);
    parts.push(isSameDay(doneAt, new Date()) ? 'Done today' : `Done ${formatShort(doneAt)}`);
  } else if (task.dueDate) {
    parts.push(dueLabel(dueAsLocal(task.dueDate)));
  }
  return parts.filter(Boolean).join(' · ');
};

/** Meta line for a teammate's update: "Rahul · High · 10:05 AM". */
export const teamMeta = (task, authorFirst, { withPriority = true } = {}) =>
  [authorFirst, withPriority ? task.priority : null, formatTime(task.createdAt)].filter(Boolean).join(' · ');

/** Groups tasks by the day they were posted, newest day first. */
export const groupByDay = (tasks) => {
  const map = new Map();
  tasks.forEach((t) => {
    const key = startOfDay(t.createdAt).getTime();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(t);
  });
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([key, items]) => ({ key, date: new Date(key), items }));
};

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
